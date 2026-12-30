import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { Locale } from '@retrovia/shared';
import { type SignIn, signInSchema } from '@retrovia/shared/schemas/sign-in';
import type { Request, Response } from 'express';
import { Language } from '../accounts/language.decorator.js';
import { AuthService, type SignedIn } from '../auth/auth.service.js';
import { CurrentSession } from '../auth/current-session.decorator.js';
import { Public } from '../auth/public.decorator.js';
import { LimitGuard } from '../security/limits.js';
import { ValidationErrorResponse } from '../validation/validation-error.response.js';
import { SessionResponse } from './session.response.js';
import { SessionsService } from './sessions.service.js';

@Controller('session')
export class SessionsController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionsService,
  ) {}

  @Public()
  @UseGuards(LimitGuard)
  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Sign in with an email and a password' })
  @ApiNoContentResponse({ description: 'This browser is signed in.' })
  @ApiBadRequestResponse({ description: 'The body is not valid JSON.' })
  @ApiUnauthorizedResponse({
    description:
      'The email or the password is wrong. The answer is the same when the email has no account, or was not confirmed yet. With the right password, a new link to confirm it is on its way.',
  })
  @ApiForbiddenResponse({ description: 'The request came from another site.' })
  @ApiUnprocessableEntityResponse({
    description: 'The email is not valid, or the password is empty.',
    type: ValidationErrorResponse,
  })
  @ApiTooManyRequestsResponse({
    description:
      'Too many tries for this email in a minute, or from this IP address in an hour. `Retry-After` says how many seconds to wait.',
  })
  async signIn(
    @Body({ schema: signInSchema }) body: SignIn,
    @Language() locale: Locale,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    response.append('Set-Cookie', await this.sessions.signIn(body, locale));
  }

  @Get()
  @ApiOperation({ summary: 'Say who is signed in' })
  @ApiOkResponse({
    description: 'The account of this browser.',
    type: SessionResponse,
  })
  @ApiUnauthorizedResponse({ description: 'Nobody is signed in.' })
  getSession(@CurrentSession() { email }: SignedIn): SessionResponse {
    return { email };
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Sign out of this browser' })
  @ApiNoContentResponse({ description: 'The session no longer exists.' })
  @ApiUnauthorizedResponse({ description: 'Nobody is signed in.' })
  @ApiForbiddenResponse({ description: 'The request came from another site.' })
  async signOut(
    @Req() { headers }: Request,
    @CurrentSession() signedIn: SignedIn,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    response.append('Set-Cookie', await this.auth.signOut(signedIn, headers));
  }
}
