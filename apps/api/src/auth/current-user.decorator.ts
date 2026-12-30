import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { BetterAuth } from './better-auth.js';

export type SignedInUser = BetterAuth['$Infer']['Session']['user'];

declare module 'express-serve-static-core' {
  interface Request {
    /** Set by AuthGuard on every route that is not public. */
    user?: SignedInUser;
  }
}

export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<Request>().user,
);
