import { createHash, randomBytes } from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';
import {
  GoneException,
  Inject,
  Injectable,
  Logger,
  type OnApplicationShutdown,
} from '@nestjs/common';
import type { Locale } from '@retrovia/shared';
import {
  CONFIRMATION_LINK_HOURS,
  type ConfirmEmail,
} from '@retrovia/shared/schemas/confirm-email';
import type { SignUp } from '@retrovia/shared/schemas/sign-up';
import { fromNodeHeaders } from 'better-auth/node';
import { BETTER_AUTH, type BetterAuth } from '../auth/better-auth.js';
import { EmailService } from '../email/email.service.js';
import type { User } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AccountEmails } from './account-emails.js';
import { hashPassword } from './password/hash-password.js';

// The name Better Auth gives to signing in with a password.
const PASSWORD_PROVIDER = 'credential';
const TOKEN_BYTES = 32;
const CONFIRMATION_LINK_MS = CONFIRMATION_LINK_HOURS * 60 * 60 * 1000;
// Longer than one link, because a new one can replace it. An account that is
// never confirmed will be deleted by then (#37).
export const SIGN_UP_PROOF_MS = 7 * 24 * 60 * 60 * 1000;

type Choice = { passwordHash: string; proof: string };

function getConfirmationKey(accountId: string) {
  return `confirm-email:${accountId.toLowerCase()}`;
}

function getSignUpKey(accountId: string) {
  return `sign-up:${accountId.toLowerCase()}`;
}

function createToken() {
  return randomBytes(TOKEN_BYTES).toString('base64url');
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('base64url');
}

@Injectable()
export class AccountsService implements OnApplicationShutdown {
  private readonly logger = new Logger(AccountsService.name);
  private readonly unfinished = new Set<Promise<void>>();

  constructor(
    @Inject(BETTER_AUTH) private readonly auth: BetterAuth,
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly accountEmails: AccountEmails,
  ) {}

  // By now, every request that was in progress has its answer.
  async onApplicationShutdown(): Promise<void> {
    await Promise.all(this.unfinished);
  }

  /** Gives the proof, for this browser, of who chose the password. */
  async signUp({ email, password }: SignUp, locale: Locale): Promise<string> {
    // Before looking for the account: a faster answer would reveal that it exists.
    const passwordHash = await hashPassword(password);
    const proof = createToken();

    const { count } = await this.prisma.user.createMany({
      data: { email },
      skipDuplicates: true,
    });
    const user = await this.prisma.user.findUniqueOrThrow({ where: { email } });
    if (count === 0) {
      this.logger.log(`Repeated sign-up for account ${user.id}`);
    }

    this.runAfterAnswer(user.id, () =>
      user.emailVerified
        ? this.emailService.send(
            email,
            this.accountEmails.writeAlreadyRegistered(locale),
          )
        : this.sendNewLink(user, locale, { passwordHash, proof }),
    );
    return proof;
  }

  async sendConfirmationLink(accountId: string, locale: Locale): Promise<void> {
    // Without a password, the link would activate an account nobody can use.
    const user = await this.prisma.user.findUnique({
      where: { id: accountId, accounts: { some: {} } },
    });
    if (user) {
      this.runAfterAnswer(accountId, () => this.sendNewLink(user, locale));
    }
  }

  /** Gives the cookies of a session, if this is the browser that signed up. */
  async confirmEmail(
    { accountId, token }: ConfirmEmail,
    proof?: string,
  ): Promise<string[]> {
    const signedUpHere = await this.prisma.$transaction(async (tx) => {
      // Changing the account first makes a new link for it wait for this one.
      const { count } = await tx.user.updateMany({
        where: { id: accountId, emailVerified: false },
        data: { emailVerified: true },
      });
      const wasActive =
        count === 0 && (await tx.user.count({ where: { id: accountId } })) > 0;
      // The proof works once, with the link. Later, only the password signs in.
      if (wasActive) return false;

      const link = await tx.verification.deleteMany({
        where: {
          identifier: getConfirmationKey(accountId),
          value: hashToken(token),
          expiresAt: { gt: new Date() },
        },
      });
      if (count === 0 || link.count === 0) {
        throw new GoneException('The link expired or was replaced');
      }

      const signUp = await tx.verification.findFirst({
        where: {
          identifier: getSignUpKey(accountId),
          expiresAt: { gt: new Date() },
        },
      });
      await tx.verification.deleteMany({
        where: { identifier: getSignUpKey(accountId) },
      });
      return proof !== undefined && signUp?.value === hashToken(proof);
    });
    if (!signedUpHere) return [];

    const { headers } = await this.auth.api.startSession({
      body: { userId: accountId },
      returnHeaders: true,
    });
    return headers.getSetCookie();
  }

  async isSignedIn(
    accountId: string,
    headers: IncomingHttpHeaders,
  ): Promise<boolean> {
    const current = await this.auth.api.getSession({
      headers: fromNodeHeaders(headers),
      query: { disableRefresh: true },
    });
    return current?.user.id === accountId.toLowerCase();
  }

  /** Does nothing for an account that is already confirmed. */
  private async sendNewLink(
    { id: accountId, email }: User,
    locale: Locale,
    choice?: Choice,
  ): Promise<void> {
    const token = createToken();
    const identifier = getConfirmationKey(accountId);

    // The password, its proof and the link change together, so a link never
    // activates the password of another sign-up.
    const isPending = await this.prisma.$transaction(async (tx) => {
      // Changing the user first makes two new links wait for each other.
      const { count } = await tx.user.updateMany({
        where: { id: accountId, emailVerified: false },
        data: { updatedAt: new Date() },
      });
      if (count === 0) return false;

      if (choice) {
        const { passwordHash, proof } = choice;
        const key = { providerId: PASSWORD_PROVIDER, accountId };
        await tx.account.upsert({
          where: { providerId_accountId: key },
          create: { ...key, userId: accountId, password: passwordHash },
          update: { password: passwordHash },
        });
        const signUp = { identifier: getSignUpKey(accountId) };
        await tx.verification.deleteMany({ where: signUp });
        await tx.verification.create({
          data: {
            ...signUp,
            value: hashToken(proof),
            expiresAt: new Date(Date.now() + SIGN_UP_PROOF_MS),
          },
        });
      }
      await tx.verification.deleteMany({ where: { identifier } });
      await tx.verification.create({
        data: {
          identifier,
          value: hashToken(token),
          expiresAt: new Date(Date.now() + CONFIRMATION_LINK_MS),
        },
      });
      return true;
    });
    if (isPending) {
      await this.emailService.send(
        email,
        this.accountEmails.writeConfirmation(locale, accountId, token),
      );
    }
  }

  /** Only an existing account has this work, so waiting for it would reveal the account. */
  private runAfterAnswer(accountId: string, work: () => Promise<void>): void {
    const run = Promise.resolve()
      .then(work)
      .catch((error: Error & { code?: string }) => {
        // The message of the error can have the address.
        this.logger.error(
          `No email for account ${accountId}: ${error.code ?? error.name}`,
        );
      })
      .finally(() => this.unfinished.delete(run));
    this.unfinished.add(run);
  }
}
