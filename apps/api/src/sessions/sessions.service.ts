import {
  ForbiddenException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { SignIn } from '@retrovia/shared/schemas/sign-in';
import {
  checkPassword,
  hashPassword,
} from '../accounts/password/hash-password.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  SessionResponse,
  UnconfirmedEmailResponse,
} from './session.response.js';

@Injectable()
export class SessionsService {
  private readonly nobodysPassword = hashPassword('');

  constructor(private readonly prisma: PrismaService) {}

  /** Gives the id of the account, if the person can enter. */
  async signIn({ email, password }: SignIn): Promise<string> {
    const account = await this.prisma.account.findUnique({ where: { email } });

    // An unknown email takes as long as a wrong password, or it would show who has an account.
    const isCorrect = await checkPassword(
      password,
      account?.passwordHash ?? (await this.nobodysPassword),
    );
    if (!account || !isCorrect) {
      throw new UnauthorizedException('Wrong email or password');
    }
    if (!account.emailConfirmedAt) {
      throw new ForbiddenException({
        statusCode: HttpStatus.FORBIDDEN,
        message: 'The email is not confirmed',
        accountId: account.id,
      } satisfies UnconfirmedEmailResponse);
    }

    await this.prisma.session.deleteMany({
      where: { accountId: account.id, expiresAt: { lte: new Date() } },
    });
    return account.id;
  }

  async getSession(accountId: string): Promise<SessionResponse> {
    return this.prisma.account.findUniqueOrThrow({
      where: { id: accountId },
      select: { email: true },
    });
  }
}
