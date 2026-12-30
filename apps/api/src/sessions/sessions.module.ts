import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
} from '@nestjs/common';
import { minutes, ThrottlerModule } from '@nestjs/throttler';
import type { Request } from 'express';
import session from 'express-session';
import { requireEnv } from '../config/require-env.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { getCookieSettings } from '../security/cookie.js';
import { SESSION_LIFETIME_MS, SessionStore } from './session.store.js';
import { SessionsController } from './sessions.controller.js';
import { SessionsService } from './sessions.service.js';

@Module({
  imports: [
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
export class SessionsModule implements NestModule {
  constructor(private readonly prisma: PrismaService) {}

  configure(consumer: MiddlewareConsumer): void {
    const { prefix, options } = getCookieSettings();
    consumer
      .apply(
        session({
          name: `${prefix}session`,
          secret: requireEnv('SESSION_SECRET'),
          store: new SessionStore(this.prisma, options),
          cookie: { ...options, maxAge: SESSION_LIFETIME_MS },
          // The web app is in front of the API, and only it has HTTPS.
          proxy: true,
          resave: false,
          rolling: true,
          saveUninitialized: false,
        }),
      )
      .forRoutes('*path');
  }
}
