import {
  ForbiddenException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { SignIn } from '@retrovia/shared/schemas/sign-in';
import { isAPIError } from 'better-auth/api';
import { fromNodeHeaders } from 'better-auth/node';
import type { IncomingHttpHeaders } from 'node:http';
import { AccountsService } from '../accounts/accounts.service.js';
import { BETTER_AUTH, type BetterAuth } from '../auth/better-auth.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UnconfirmedEmailResponse } from './session.response.js';

@Injectable()
export class SessionsService {
  constructor(
    @Inject(BETTER_AUTH) private readonly auth: BetterAuth,
    private readonly prisma: PrismaService,
    private readonly accounts: AccountsService,
  ) {}

  /** Gives the cookies of the new session. */
  async signIn(body: SignIn): Promise<string[]> {
    try {
      const { headers } = await this.auth.api.signInEmail({
        body,
        returnHeaders: true,
      });
      return headers.getSetCookie();
    } catch (error) {
      if (!isAPIError(error)) throw error;
      const status = error.statusCode as HttpStatus;
      if (status === HttpStatus.FORBIDDEN) {
        throw await this.describeUnconfirmed(body.email);
      }
      if (status < HttpStatus.INTERNAL_SERVER_ERROR) {
        throw new UnauthorizedException('Wrong email or password');
      }
      throw error;
    }
  }

  /** Gives the cookies that erase the ones of the session. */
  async signOut(
    token: string,
    headers: IncomingHttpHeaders,
  ): Promise<string[]> {
    // Better Auth says it signed out even when the database fails to delete.
    await this.prisma.session.deleteMany({ where: { token } });
    const answer = await this.auth.api.signOut({
      headers: fromNodeHeaders(headers),
      returnHeaders: true,
    });
    return answer.headers.getSetCookie();
  }

  private async describeUnconfirmed(email: string) {
    const { id } = await this.prisma.user.findUniqueOrThrow({
      where: { email },
    });
    return new ForbiddenException({
      statusCode: HttpStatus.FORBIDDEN,
      message: 'The email is not confirmed',
      linkToken: await this.accounts.createExpiredLink(id),
    } satisfies UnconfirmedEmailResponse);
  }
}
