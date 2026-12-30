import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { SignedIn } from './auth.service.js';

declare module 'express-serve-static-core' {
  interface Request {
    /** Set by AuthGuard on every route that is not public. */
    signedIn?: SignedIn;
  }
}

export const CurrentSession = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<Request>().signedIn,
);
