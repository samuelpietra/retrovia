import { type ExecutionContext, Injectable } from '@nestjs/common';
import {
  hours,
  minutes,
  ThrottlerGuard,
  type ThrottlerLimitDetail,
  ThrottlerModule,
} from '@nestjs/throttler';
import type { Request, Response } from 'express';

export const limitsModule = ThrottlerModule.forRoot([
  {
    // Someone guessing a password can change address, but not the account.
    name: 'email',
    ttl: minutes(1),
    limit: 5,
    getTracker: ({ body, ip }: Partial<Request>) => {
      const { email } = (body ?? {}) as { email?: unknown };
      return typeof email === 'string' ? email.toLowerCase() : String(ip);
    },
  },
  {
    // Someone trying a common password on many accounts can't change address as
    // easily. There is room for the people who share a connection.
    name: 'address',
    ttl: hours(1),
    limit: 30,
  },
]);

@Injectable()
export class LimitGuard extends ThrottlerGuard {
  /**
   * The library checks the shortest limit first. An address that is already
   * refused would still use up the tries of someone else's email.
   */
  override async onModuleInit(): Promise<void> {
    await super.onModuleInit();
    this.throttlers.reverse();
  }

  /** The library only says when to try again in a header with the limit's name. */
  protected override throwThrottlingException(
    context: ExecutionContext,
    detail: ThrottlerLimitDetail,
  ): Promise<void> {
    const response = context.switchToHttp().getResponse<Response>();
    response.header('Retry-After', String(detail.timeToBlockExpire));
    return super.throwThrottlingException(context, detail);
  }
}
