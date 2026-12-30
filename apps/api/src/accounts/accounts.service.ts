import { randomBytes } from 'node:crypto';
import {
  GoneException,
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
import { EmailService } from '../email/email.service.js';
import type { Account } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { hashToken } from '../security/hash-token.js';
import { AccountEmails } from './account-emails.js';
import { hashPassword } from './password/hash-password.js';
import { signPassword } from './sign-password.js';

const TOKEN_BYTES = 32;
export const CONFIRMATION_LINK_MS = CONFIRMATION_LINK_HOURS * 60 * 60 * 1000;

@Injectable()
export class AccountsService implements OnApplicationShutdown {
  private readonly logger = new Logger(AccountsService.name);
  private readonly unfinished = new Set<Promise<void>>();

  constructor(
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

    const { count } = await this.prisma.account.createMany({
      data: { email, passwordHash },
      skipDuplicates: true,
    });
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { email },
    });
    if (count === 0) {
      this.logger.log(`Repeated sign-up for account ${account.id}`);
    }

    this.runAfterAnswer(account.id, () =>
      account.emailConfirmedAt
        ? this.emailService.send(
            email,
            this.accountEmails.writeAlreadyRegistered(locale),
          )
        : this.sendNewLink(account, locale, passwordHash),
    );
    return signPassword(passwordHash);
  }

  async sendConfirmationLink(accountId: string, locale: Locale): Promise<void> {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
    });
    if (account) {
      this.runAfterAnswer(accountId, () => this.sendNewLink(account, locale));
    }
  }

  /** Says if the link was opened in the browser that signed up. */
  async confirmEmail(
    { accountId, token }: ConfirmEmail,
    proof?: string,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      // Changing the account first makes a new link for it wait for this one.
      const { count } = await tx.account.updateMany({
        where: { id: accountId, emailConfirmedAt: null },
        data: { emailConfirmedAt: new Date() },
      });
      if (
        count === 0 &&
        (await tx.account.count({ where: { id: accountId } }))
      ) {
        return false;
      }

      const link = await tx.emailConfirmation.deleteMany({
        where: {
          accountId,
          tokenHash: hashToken(token),
          expiresAt: { gt: new Date() },
        },
      });
      if (link.count === 0) {
        throw new GoneException('The link expired or was replaced');
      }

      const { passwordHash } = await tx.account.findUniqueOrThrow({
        where: { id: accountId },
      });
      return proof === signPassword(passwordHash);
    });
  }

  /** Does nothing for an account that is already confirmed. */
  private async sendNewLink(
    { id: accountId, email }: Account,
    locale: Locale,
    passwordHash?: string,
  ): Promise<void> {
    const token = randomBytes(TOKEN_BYTES).toString('base64url');
    const link = {
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + CONFIRMATION_LINK_MS),
    };

    // The password and the link change together, so a link never activates
    // the password of another sign-up.
    const isPending = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.account.updateMany({
        where: { id: accountId, emailConfirmedAt: null },
        data: { passwordHash },
      });
      if (count === 0) return false;

      await tx.emailConfirmation.upsert({
        where: { accountId },
        create: { accountId, ...link },
        update: link,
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
