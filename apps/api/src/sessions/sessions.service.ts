import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { Locale } from '@retrovia/shared';
import type { SignIn } from '@retrovia/shared/schemas/sign-in';
import { AccountsService } from '../accounts/accounts.service.js';
import { AuthService } from '../auth/auth.service.js';

@Injectable()
export class SessionsService {
  constructor(
    private readonly auth: AuthService,
    private readonly accounts: AccountsService,
  ) {}

  /** Gives the cookies of the new session. */
  async signIn(body: SignIn, locale: Locale): Promise<string[]> {
    const result = await this.auth.signIn(body);
    if (result.outcome === 'signedIn') return result.cookies;

    if (result.outcome === 'unconfirmed') {
      // Then it answers as if the password were wrong. Anyone can sign up with
      // any email, so another answer would tell which ones have an account.
      this.accounts.remindToConfirm(body.email, locale);
    }
    throw new UnauthorizedException('Wrong email or password');
  }
}
