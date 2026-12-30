import {
  type CanActivate,
  type ExecutionContext,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { isAPIError } from 'better-auth/api';
import { fromNodeHeaders } from 'better-auth/node';
import type { Request, Response } from 'express';
import { BETTER_AUTH, type BetterAuth } from './better-auth.js';
import { Public } from './public.decorator.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(BETTER_AUTH) private readonly auth: BetterAuth,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride(Public, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const { headers, response } = await this.auth.api
      .getSession({
        headers: fromNodeHeaders(request.headers),
        returnHeaders: true,
      })
      .catch((error: unknown) => {
        // The session ended while it was being renewed.
        if (
          isAPIError(error) &&
          error.statusCode === Number(HttpStatus.UNAUTHORIZED)
        ) {
          throw new UnauthorizedException();
        }
        throw error;
      });
    if (!response) throw new UnauthorizedException();

    request.signedIn = response;
    // Once a day, the session is renewed and so is its cookie.
    http.getResponse<Response>().append('Set-Cookie', headers.getSetCookie());
    return true;
  }
}
