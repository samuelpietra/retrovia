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
  ApiOperation,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { SignUp } from '@retrovia/shared/schemas/sign-up';
import { Public } from '../auth/public.decorator.js';
import { ValidationErrorResponse } from '../validation/validation-error.response.js';
import { AccountsService } from './accounts.service.js';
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
      'The sign-up was accepted. The answer is the same when the email already has an account, which stays as it was.',
  })
  @ApiBadRequestResponse({ description: 'The body is not valid JSON.' })
  @ApiForbiddenResponse({ description: 'Sign-up is closed.' })
  @ApiUnprocessableEntityResponse({
    description:
      'The email is not valid, or the password breaks a rule or is one of the most used.',
    type: ValidationErrorResponse,
  })
  signUp(@Body({ schema: signUpSchema }) body: SignUp): Promise<void> {
    return this.accounts.signUp(body);
  }
}
