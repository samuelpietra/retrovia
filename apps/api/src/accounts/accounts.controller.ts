import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiGoneResponse,
  ApiNoContentResponse,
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
import { Public } from '../auth/public.decorator.js';
import { ValidationErrorResponse } from '../validation/validation-error.response.js';
import { AccountsService } from './accounts.service.js';
import { Language } from './language.decorator.js';
import { SignUpOpenGuard } from './sign-up-open.guard.js';
import { signUpSchema } from './sign-up.schema.js';

@Controller('accounts')
export class AccountsController {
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
  @ApiForbiddenResponse({
    description: 'Sign-up is closed, or the request came from another site.',
  })
  @ApiUnprocessableEntityResponse({
    description:
      'The email is not valid, or the password breaks a rule or is one of the most used.',
    type: ValidationErrorResponse,
  })
  signUp(
    @Body({ schema: signUpSchema }) body: SignUp,
    @Language() locale: Locale,
  ): Promise<void> {
    return this.accounts.signUp(body, locale);
  }

  @Public()
  @Post('confirmation')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Activate an account with the link in the email' })
  @ApiNoContentResponse({
    description: 'The account is active. It may have been active before.',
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
  confirmEmail(
    @Body({ schema: confirmEmailSchema }) body: ConfirmEmail,
  ): Promise<void> {
    return this.accounts.confirmEmail(body);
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
