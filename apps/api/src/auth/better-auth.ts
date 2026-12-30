import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import {
  checkPassword,
  hashPassword,
} from '../accounts/password/hash-password.js';
import { requireEnv } from '../config/require-env.js';
import type { PrismaService } from '../prisma/prisma.service.js';

const DAY_SECONDS = 24 * 60 * 60;

/** Only our controllers call it. Its own routes are not open. */
export function createBetterAuth(prisma: PrismaService) {
  return betterAuth({
    // With HTTPS here, the cookie is `Secure`.
    baseURL: requireEnv('WEB_URL'),
    secret: requireEnv('BETTER_AUTH_SECRET'),
    database: prismaAdapter(prisma, {
      provider: 'postgresql',
      transaction: true,
    }),
    advanced: {
      cookiePrefix: 'retrovia',
      database: { generateId: false },
      ipAddress: { disableIpTracking: true },
    },
    session: { expiresIn: 30 * DAY_SECONDS, updateAge: DAY_SECONDS },
    emailAndPassword: {
      enabled: true,
      // AccountsService creates the accounts. See docs/adr/0013-better-auth.md.
      disableSignUp: true,
      requireEmailVerification: true,
      password: {
        hash: hashPassword,
        verify: ({ hash, password }) => checkPassword(password, hash),
      },
    },
    logger: { level: 'error' },
  });
}

export const BETTER_AUTH = Symbol('Better Auth');
export type BetterAuth = ReturnType<typeof createBetterAuth>;
