import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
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
  ApiOkResponse,
  ApiOperation,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { Locale } from '@retrovia/shared';
import {
  type ConfirmEmail,
  confirmEmailSchema,
  type NewConfirmationLink,
  newConfirmationLinkSchema,
} from '@retrovia/shared/schemas/confirm-email';
import type { SignUp } from '@retrovia/shared/schemas/sign-up';
import { createCookieGetter, parseCookies } from 'better-auth/cookies';
import type { CookieOptions, Request, Response } from 'express';
import { BETTER_AUTH, type BetterAuth } from '../auth/better-auth.js';
import { Public } from '../auth/public.decorator.js';
import { ValidationErrorResponse } from '../validation/validation-error.response.js';
import { AccountsService } from './accounts.service.js';
import { ConfirmedEmailResponse } from './confirmed-email.response.js';
import { Language } from './language.decorator.js';
import { SignUpOpenGuard } from './sign-up-open.guard.js';
import { signUpSchema } from './sign-up.schema.js';

// Longer than one link, because a new one can replace it. An account that is
// never confirmed will be deleted by then (#37).
const SIGN_UP_COOKIE_MS = 7 * 24 * 60 * 60 * 1000;

@Controller('accounts')
export class AccountsController {
  /** Tells which browser signed up. It looks the same for a repeated email. */
  private readonly cookie: { name: string; options: CookieOptions };

  constructor(
    private readonly accounts: AccountsService,
    @Inject(BETTER_AUTH) auth: BetterAuth,
  ) {
    const { name, attributes } = createCookieGetter(auth.options)('sign_up');
    const { secure } = attributes;
    this.cookie = {
      name,
      options: { httpOnly: true, sameSite: 'lax', path: '/', secure },
    };
  }

  @Public()
  @UseGuards(SignUpOpenGuard)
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
  async signUp(
    @Body({ schema: signUpSchema }) body: SignUp,
    @Language() locale: Locale,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const proof = await this.accounts.signUp(body, locale);
    response.cookie(this.cookie.name, proof, {
      ...this.cookie.options,
      maxAge: SIGN_UP_COOKIE_MS,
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
    description: 'The values are not from a link.',
    type: ValidationErrorResponse,
  })
  async confirmEmail(
    @Body({ schema: confirmEmailSchema }) body: ConfirmEmail,
    @Req() { headers }: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ConfirmedEmailResponse> {
    const { name, options } = this.cookie;
    const proof = parseCookies(headers.cookie ?? '').get(name);
    const session = await this.accounts.confirmEmail(body, proof);
    if (session.length === 0) {
      const { accountId } = body;
      return { signedIn: await this.accounts.isSignedIn(accountId, headers) };
    }

    response.append('Set-Cookie', session);
    response.clearCookie(name, options);
    return { signedIn: true };
  }

  @Public()
  @Post('confirmation-link')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Send another link to confirm the email' })
  @ApiAcceptedResponse({
    description:
      'A new link is on its way, and the previous one stops working. The answer is the same when the account is already confirmed or does not exist, and then no email is sent.',
  })
  @ApiBadRequestResponse({ description: 'The body is not valid JSON.' })
  @ApiForbiddenResponse({ description: 'The request came from another site.' })
  @ApiUnprocessableEntityResponse({
    description: 'The account is not a valid id.',
    type: ValidationErrorResponse,
  })
  sendConfirmationLink(
    @Body({ schema: newConfirmationLinkSchema })
    { accountId }: NewConfirmationLink,
    @Language() locale: Locale,
  ): Promise<void> {
    return this.accounts.sendConfirmationLink(accountId, locale);
  }
}
