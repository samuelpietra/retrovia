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
import { CONFIRMATION_LINK_HOURS } from '@retrovia/shared/schemas/confirm-email';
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

// Far enough that no difference between clocks makes a link work again.
const EXPIRED = new Date(0);

function getSignUpKey(accountId: string) {
  return `sign-up:${accountId}`;
}

function createToken() {
  return randomBytes(TOKEN_BYTES).toString('base64url');
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('base64url');
}

/** The value is the account, so an old link still says which one wants another. */
function getLinkKey(token: string) {
  return `confirm-email:${hashToken(token)}`;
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

    this.runAfterAnswer(user, () =>
      user.emailVerified
        ? this.emailService.send(
            email,
            this.accountEmails.writeAlreadyRegistered(locale),
          )
        : this.sendNewLink(user, locale, { passwordHash, proof }),
    );
    return proof;
  }

  async sendConfirmationLink(token: string, locale: Locale): Promise<void> {
    const link = await this.findLink(token);
    // Without a password, the link would activate an account nobody can use.
    const user =
      link &&
      (await this.prisma.user.findUnique({
        where: { id: link.value, accounts: { some: {} } },
      }));
    if (user) {
      this.runAfterAnswer(user, () => this.sendNewLink(user, locale));
    }
  }

  /** For someone who gave the right password before confirming the email. */
  remindToConfirm(email: string, locale: Locale): void {
    this.runAfterAnswer(
      // Prisma only looks for it when it is awaited.
      this.prisma.user.findUniqueOrThrow({ where: { email } }),
      (user) => this.sendNewLink(user, locale),
    );
  }

  /** Gives the cookies of a session too, if this is the browser that signed up. */
  async confirmEmail(
    token: string,
    proof?: string,
  ): Promise<{ accountId: string; session: string[] }> {
    const link = await this.findLink(token);
    if (!link) throw new GoneException('The link was replaced');
    const accountId = link.value;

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

      const stillWorks = await tx.verification.count({
        where: { id: link.id, expiresAt: { gt: new Date() } },
      });
      if (count === 0 || stillWorks === 0) {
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
    if (!signedUpHere) return { accountId, session: [] };

    const { headers } = await this.auth.api.startSession({
      body: { userId: accountId },
      returnHeaders: true,
    });
    return { accountId, session: headers.getSetCookie() };
  }

  async isSignedIn(
    accountId: string,
    headers: IncomingHttpHeaders,
  ): Promise<boolean> {
    const current = await this.auth.api.getSession({
      headers: fromNodeHeaders(headers),
      query: { disableRefresh: true },
    });
    return current?.user.id === accountId;
  }

  /** Finds an expired or replaced link too, because it can ask for another. */
  private findLink(token: string) {
    return this.prisma.verification.findFirst({
      where: { identifier: getLinkKey(token) },
    });
  }

  /** Does nothing for an account that is already confirmed. */
  private async sendNewLink(
    { id: accountId, email }: User,
    locale: Locale,
    choice?: Choice,
  ): Promise<void> {
    const token = createToken();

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
      await tx.verification.updateMany({
        where: { value: accountId, expiresAt: { gt: EXPIRED } },
        data: { expiresAt: EXPIRED },
      });
      await tx.verification.create({
        data: {
          identifier: getLinkKey(token),
          value: accountId,
          expiresAt: new Date(Date.now() + CONFIRMATION_LINK_MS),
        },
      });
      return true;
    });
    if (isPending) {
      await this.emailService.send(
        email,
        this.accountEmails.writeConfirmation(locale, token),
      );
    }
  }

  /** Only an existing account has this work, so waiting for it would reveal the account. */
  private runAfterAnswer(
    account: User | Promise<User>,
    work: (user: User) => Promise<void>,
  ): void {
    const run = this.runAndLog(account, work).finally(() =>
      this.unfinished.delete(run),
    );
    this.unfinished.add(run);
  }

  private async runAndLog(
    account: User | Promise<User>,
    work: (user: User) => Promise<void>,
  ): Promise<void> {
    let accountId: string | undefined;
    try {
      const user = await account;
      accountId = user.id;
      await work(user);
    } catch (reason) {
      const error = reason as Error & { code?: string };
      // The message of the error can have the address.
      this.logger.error(
        `No email for account ${accountId}: ${error.code ?? error.name}`,
      );
    }
  }
}
