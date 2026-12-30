import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiGoneResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTooManyRequestsResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { hours, SkipThrottle, Throttle } from '@nestjs/throttler';
import type { Locale } from '@retrovia/shared';
import {
  type ConfirmationLink,
  confirmationLinkSchema,
} from '@retrovia/shared/schemas/confirm-email';
import type {
  ForgotPassword,
  NewPassword,
} from '@retrovia/shared/schemas/new-password';
import type { SignUp } from '@retrovia/shared/schemas/sign-up';
import type { CookieOptions, Request, Response } from 'express';
import { AuthService } from '../auth/auth.service.js';
import { Public } from '../auth/public.decorator.js';
import { LimitGuard } from '../security/limits.js';
import { ValidationErrorResponse } from '../validation/validation-error.response.js';
import { AccountsService, SIGN_UP_PROOF_MS } from './accounts.service.js';
import { ConfirmedEmailResponse } from './confirmed-email.response.js';
import { Language } from './language.decorator.js';
import { SignUpOpenGuard } from './sign-up-open.guard.js';
import {
  forgotPasswordSchema,
  newPasswordSchema,
  signUpSchema,
} from './account.schemas.js';

// Each of these requests can send an email. Refused ones count too.
const EMAILS_PER_ADDRESS = { address: { limit: 10, ttl: hours(1) } };
const TOO_MANY =
  'Too many requests from this IP address in an hour. `Retry-After` says how many seconds to wait.';

@SkipThrottle({ email: true })
@Controller('accounts')
export class AccountsController {
  /** Tells which browser signed up. It looks the same for a repeated email. */
  private readonly cookie: { name: string; options: CookieOptions };

  constructor(
    private readonly accounts: AccountsService,
    private readonly auth: AuthService,
  ) {
    const { name, secure } = auth.describeCookie('sign_up');
    this.cookie = {
      name,
      options: { httpOnly: true, sameSite: 'lax', path: '/', secure },
    };
  }

  @Public()
  @UseGuards(SignUpOpenGuard, LimitGuard)
  @Throttle(EMAILS_PER_ADDRESS)
  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Create an account with an email and a password' })
  @ApiAcceptedResponse({
    description:
      'The sign-up was accepted, and an email is on its way. The answer is the same when the email already has an account. A confirmed one stays as it was.',
  })
  @ApiBadRequestResponse({ description: 'The body is not valid JSON.' })
  @ApiForbiddenResponse({
    description: 'Sign-up is closed, or the request came from another site.',
  })
  @ApiUnprocessableEntityResponse({
    description:
      'The email is not valid, or the password breaks a rule or is one of the most used.',
    type: ValidationErrorResponse,
  })
  @ApiTooManyRequestsResponse({ description: TOO_MANY })
  async signUp(
    @Body({ schema: signUpSchema }) body: SignUp,
    @Language() locale: Locale,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const proof = await this.accounts.signUp(body, locale);
    response.cookie(this.cookie.name, proof, {
      ...this.cookie.options,
      maxAge: SIGN_UP_PROOF_MS,
    });
  }

  @Public()
  @Post('confirmation')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate an account with the link in the email' })
  @ApiOkResponse({
    description:
      'The account is active. It may have been active before. The browser that signed up is signed in too.',
    type: ConfirmedEmailResponse,
  })
  @ApiBadRequestResponse({ description: 'The body is not valid JSON.' })
  @ApiGoneResponse({
    description: 'The link expired, or a newer one replaced it.',
  })
  @ApiForbiddenResponse({ description: 'The request came from another site.' })
  @ApiUnprocessableEntityResponse({
    description: 'The value is not from a link.',
    type: ValidationErrorResponse,
  })
  async confirmEmail(
    @Body({ schema: confirmationLinkSchema }) { token }: ConfirmationLink,
    @Req() { headers }: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ConfirmedEmailResponse> {
    const { name, options } = this.cookie;
    const proof = this.auth.readCookie(headers, name);
    const { accountId, session } = await this.accounts.confirmEmail(
      token,
      proof,
    );
    if (session.length === 0) {
      const current = await this.auth.getSession(headers);
      return { signedIn: current?.accountId === accountId };
    }

    response.append('Set-Cookie', session);
    response.clearCookie(name, options);
    return { signedIn: true };
  }

  @Public()
  @UseGuards(LimitGuard)
  @Throttle(EMAILS_PER_ADDRESS)
  @Post('confirmation-link')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Send another link to confirm the email' })
  @ApiAcceptedResponse({
    description:
      'A new link is on its way, and the previous one stops working. It takes the token of any earlier link, expired or not. The answer is the same when the account is already confirmed or the token is unknown, and then no email is sent.',
  })
  @ApiBadRequestResponse({ description: 'The body is not valid JSON.' })
  @ApiForbiddenResponse({ description: 'The request came from another site.' })
  @ApiUnprocessableEntityResponse({
    description: 'The value is not from a link.',
    type: ValidationErrorResponse,
  })
  @ApiTooManyRequestsResponse({ description: TOO_MANY })
  sendConfirmationLink(
    @Body({ schema: confirmationLinkSchema }) { token }: ConfirmationLink,
    @Language() locale: Locale,
  ): Promise<void> {
    return this.accounts.sendConfirmationLink(token, locale);
  }

  @Public()
  @UseGuards(LimitGuard)
  @Throttle(EMAILS_PER_ADDRESS)
  @Post('password-link')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Send a link to choose a new password' })
  @ApiAcceptedResponse({
    description:
      'If the email has an account, a link is on its way, and the previous one stops working. An account that was not confirmed gets the link to confirm it. The answer is the same when the email has no account, and then no email is sent.',
  })
  @ApiBadRequestResponse({ description: 'The body is not valid JSON.' })
  @ApiForbiddenResponse({ description: 'The request came from another site.' })
  @ApiUnprocessableEntityResponse({
    description: 'The email is not valid.',
    type: ValidationErrorResponse,
  })
  @ApiTooManyRequestsResponse({ description: TOO_MANY })
  sendPasswordLink(
    @Body({ schema: forgotPasswordSchema }) { email }: ForgotPassword,
    @Language() locale: Locale,
  ): void {
    this.accounts.forgotPassword(email, locale);
  }

  @Public()
  @Post('password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Set a new password with the link in the email' })
  @ApiNoContentResponse({
    description:
      'The new password works, and every session of the account ended. Nobody is signed in by this, and an email says it happened.',
  })
  @ApiBadRequestResponse({ description: 'The body is not valid JSON.' })
  @ApiGoneResponse({
    description:
      'The link expired, was used or was replaced by a newer one. The password stays the same.',
  })
  @ApiForbiddenResponse({ description: 'The request came from another site.' })
  @ApiUnprocessableEntityResponse({
    description: 'The password breaks a rule or is one of the most used.',
    type: ValidationErrorResponse,
  })
  setPassword(
    @Body({ schema: newPasswordSchema }) body: NewPassword,
    @Language() locale: Locale,
  ): Promise<void> {
    return this.accounts.setPassword(body, locale);
  }
}
