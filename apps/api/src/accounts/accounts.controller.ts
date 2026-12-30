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
import type { Request, Response } from 'express';
import { Public } from '../auth/public.decorator.js';
import { getCookieSettings, readCookie } from '../security/cookie.js';
import { startSession } from '../sessions/browser-session.js';
import { ValidationErrorResponse } from '../validation/validation-error.response.js';
import { AccountsService, CONFIRMATION_LINK_MS } from './accounts.service.js';
import { ConfirmedEmailResponse } from './confirmed-email.response.js';
import { Language } from './language.decorator.js';
import { SignUpOpenGuard } from './sign-up-open.guard.js';
import { signUpSchema } from './sign-up.schema.js';

@Controller('accounts')
export class AccountsController {
  private readonly cookie = getCookieSettings();
  private readonly cookieName = `${this.cookie.prefix}sign-up`;

  constructor(private readonly accounts: AccountsService) {}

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
  @ApiForbiddenResponse({ description: 'Sign-up is closed.' })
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
    response.cookie(this.cookieName, proof, {
      ...this.cookie.options,
      maxAge: CONFIRMATION_LINK_MS,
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
  @ApiUnprocessableEntityResponse({
    description: 'The values are not from a link.',
    type: ValidationErrorResponse,
  })
  async confirmEmail(
    @Body({ schema: confirmEmailSchema }) body: ConfirmEmail,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ConfirmedEmailResponse> {
    const proof = readCookie(request.headers.cookie, this.cookieName);
    if (await this.accounts.confirmEmail(body, proof)) {
      await startSession(request, body.accountId);
      response.clearCookie(this.cookieName, this.cookie.options);
    }
    return { signedIn: request.session.accountId === body.accountId };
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
