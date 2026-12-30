import type { IncomingHttpHeaders } from 'node:http';
import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import type { SignIn } from '@retrovia/shared/schemas/sign-in';
import { isAPIError } from 'better-auth/api';
import { createCookieGetter, parseCookies } from 'better-auth/cookies';
import { fromNodeHeaders } from 'better-auth/node';
import { PrismaService } from '../prisma/prisma.service.js';
import type { User } from '../generated/prisma/client.js';
import {
  BETTER_AUTH,
  type BetterAuth,
  PASSWORD_LINK,
  passwordLink,
} from './better-auth.js';

// The name Better Auth gives to signing in with a password.
export const PASSWORD_PROVIDER = 'credential';

/** The person who is signed in and the session of this browser. */
export interface SignedIn {
  accountId: string;
  email: string;
  sessionToken: string;
}

type SignInResult =
  | { outcome: 'signedIn'; cookies: string[] }
  | { outcome: 'wrong' }
  | { outcome: 'unconfirmed' };

/** All that the rest of the API knows about sessions. See docs/adr/0013-better-auth.md. */
@Injectable()
export class AuthService {
  constructor(
    @Inject(BETTER_AUTH) private readonly auth: BetterAuth,
    private readonly prisma: PrismaService,
  ) {}

  async signIn(body: SignIn): Promise<SignInResult> {
    const passwordHash = await this.findPasswordHash(body.email);
    try {
      const { headers, response } = await this.auth.api.signInEmail({
        body,
        returnHeaders: true,
      });
      // The password changed while this one was being checked.
      if (passwordHash !== (await this.findPasswordHash(body.email))) {
        await this.prisma.session.deleteMany({
          where: { token: response.token },
        });
        return { outcome: 'wrong' };
      }
      return { outcome: 'signedIn', cookies: headers.getSetCookie() };
    } catch (error) {
      if (!isAPIError(error)) throw error;
      const status = error.statusCode as HttpStatus;
      if (status === HttpStatus.FORBIDDEN) return { outcome: 'unconfirmed' };
      if (status < HttpStatus.INTERNAL_SERVER_ERROR) {
        return { outcome: 'wrong' };
      }
      throw error;
    }
  }

  /** Without the password, after another proof of who the person is. */
  async startSession(accountId: string): Promise<string[]> {
    const { headers } = await this.auth.api.startSession({
      body: { userId: accountId },
      returnHeaders: true,
    });
    return headers.getSetCookie();
  }

  async getSession(headers: IncomingHttpHeaders): Promise<SignedIn | null> {
    const current = await this.auth.api.getSession({
      headers: fromNodeHeaders(headers),
      query: { disableRefresh: true },
    });
    return current && toSignedIn(current);
  }

  /** Once a day, the session is renewed and so is its cookie. */
  async continueSession(
    headers: IncomingHttpHeaders,
  ): Promise<{ signedIn: SignedIn; cookies: string[] } | null> {
    try {
      const current = await this.auth.api.getSession({
        headers: fromNodeHeaders(headers),
        returnHeaders: true,
      });
      return (
        current.response && {
          signedIn: toSignedIn(current.response),
          cookies: current.headers.getSetCookie(),
        }
      );
    } catch (error) {
      // The session ended while it was being renewed.
      if (
        isAPIError(error) &&
        error.statusCode === Number(HttpStatus.UNAUTHORIZED)
      ) {
        return null;
      }
      throw error;
    }
  }

  /** Gives the cookies that erase the ones of the session. */
  async signOut(
    { sessionToken }: SignedIn,
    headers: IncomingHttpHeaders,
  ): Promise<string[]> {
    // Better Auth says it signed out even when the database fails to delete.
    await this.prisma.session.deleteMany({ where: { token: sessionToken } });
    const answer = await this.auth.api.signOut({
      headers: fromNodeHeaders(headers),
      returnHeaders: true,
    });
    return answer.headers.getSetCookie();
  }

  /** Gives the token of a link that sets a new password. It replaces the last one. */
  async createPasswordToken({ id, email }: User): Promise<string> {
    await this.deletePasswordLinks(id);
    const store: { token?: string } = {};
    await passwordLink.run(store, () =>
      this.auth.api.requestPasswordReset({ body: { email } }),
    );
    if (!store.token) throw new Error('Better Auth gave no token');
    return store.token;
  }

  /** Gives the account, if the token still worked. Then, call `endAccess`. */
  async setPassword(
    token: string,
    newPassword: string,
  ): Promise<string | null> {
    try {
      const store: { accountId?: string } = {};
      await passwordLink.run(store, () =>
        this.auth.api.resetPassword({ body: { token, newPassword } }),
      );
      return store.accountId ?? null;
    } catch (error) {
      if (
        isAPIError(error) &&
        error.statusCode === Number(HttpStatus.BAD_REQUEST)
      ) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Better Auth ends the sessions before the new password is there. Someone who
   * was signing in with the old one at that moment would stay in.
   */
  async endAccess(accountId: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { userId: accountId } });
    await this.deletePasswordLinks(accountId);
  }

  private async deletePasswordLinks(accountId: string): Promise<void> {
    await this.prisma.verification.deleteMany({
      where: { value: accountId, identifier: { startsWith: PASSWORD_LINK } },
    });
  }

  private async findPasswordHash(email: string): Promise<string | null> {
    const account = await this.prisma.account.findFirst({
      where: { providerId: PASSWORD_PROVIDER, user: { email } },
    });
    return account && account.password;
  }

  /** The name and the protection follow the ones of the session's cookie. */
  describeCookie(cookie: string): { name: string; secure?: boolean } {
    const { name, attributes } = createCookieGetter(this.auth.options)(cookie);
    return { name, secure: attributes.secure };
  }

  readCookie(headers: IncomingHttpHeaders, name: string): string | undefined {
    return parseCookies(headers.cookie ?? '').get(name);
  }
}

function toSignedIn({
  user,
  session,
}: BetterAuth['$Infer']['Session']): SignedIn {
  return {
    accountId: user.id,
    email: user.email,
    sessionToken: session.token,
  };
}
