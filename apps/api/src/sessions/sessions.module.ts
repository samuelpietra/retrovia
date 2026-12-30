import { Module } from '@nestjs/common';
import { minutes, ThrottlerModule } from '@nestjs/throttler';
import type { Request } from 'express';
import { AccountsModule } from '../accounts/accounts.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { SessionsController } from './sessions.controller.js';
import { SessionsService } from './sessions.service.js';

@Module({
  imports: [
    AccountsModule,
    AuthModule,
    PrismaModule,
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: minutes(1), limit: 5 }],
      // Someone guessing a password can change address, but not the account.
      getTracker: ({ body, ip }: Partial<Request>) => {
        const { email } = (body ?? {}) as { email?: unknown };
        return typeof email === 'string' ? email.toLowerCase() : String(ip);
      },
    }),
  ],
  controllers: [SessionsController],
  providers: [SessionsService],
})
export class SessionsModule {}
