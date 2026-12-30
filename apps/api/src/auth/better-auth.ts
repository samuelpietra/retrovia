import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import { PASSWORD_LINK_MINUTES } from '@retrovia/shared/schemas/new-password';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import {
  checkPassword,
  hashPassword,
} from '../accounts/password/hash-password.js';
import { requireEnv } from '../config/require-env.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { startSessionPlugin } from './start-session.plugin.js';

const DAY_SECONDS = 24 * 60 * 60;
// What Better Auth recommends. It only warns about a shorter one.
const MIN_SECRET_LENGTH = 32;

function getSecret(webUrl: string) {
  const secret = requireEnv('BETTER_AUTH_SECRET');
  // The one in .env.example is shorter, so it never signs a real session.
  if (webUrl.startsWith('https:') && secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      'BETTER_AUTH_SECRET is too short. Create one with: openssl rand -base64 32',
    );
  }
  return secret;
}

// The name Better Auth gives to a link that sets a new password.
const LIBRARY_NAME = 'reset-password';
// It also looks for a link by its own name and what was sent, without the hash.
// With that name here, the hash in the database would work as the token.
export const PASSWORD_LINK = 'password-link:';

/** The library gives these to functions, and this takes them to who asked. */
export const passwordLink = new AsyncLocalStorage<{
  token?: string;
  accountId?: string;
}>();

/** Only our controllers call it. Its own routes are not open. */
export function createBetterAuth(prisma: PrismaService) {
  const webUrl = requireEnv('WEB_URL');
  return betterAuth({
    // With HTTPS here, the cookie is `Secure`.
    baseURL: webUrl,
    secret: getSecret(webUrl),
    database: prismaAdapter(prisma, {
      provider: 'postgresql',
      transaction: true,
    }),
    advanced: {
      cookiePrefix: 'retrovia',
      database: { generateId: false },
      ipAddress: { disableIpTracking: true },
    },
    // It would delete the expired links, which can still ask for another.
    verification: {
      disableCleanup: true,
      storeIdentifier: {
        default: 'plain',
        overrides: {
          // Someone who reads the database can't rebuild the link.
          [LIBRARY_NAME]: {
            hash: (key) =>
              Promise.resolve(
                `${PASSWORD_LINK}${createHash('sha256').update(key).digest('base64url')}`,
              ),
          },
        },
      },
    },
    session: { expiresIn: 30 * DAY_SECONDS, updateAge: DAY_SECONDS },
    emailAndPassword: {
      enabled: true,
      // AccountsService creates the accounts. See docs/adr/0013-better-auth.md.
      disableSignUp: true,
      requireEmailVerification: true,
      resetPasswordTokenExpiresIn: PASSWORD_LINK_MINUTES * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ token }) => {
        Object.assign(passwordLink.getStore() ?? {}, { token });
        return Promise.resolve();
      },
      onPasswordReset: ({ user }) => {
        Object.assign(passwordLink.getStore() ?? {}, { accountId: user.id });
        return Promise.resolve();
      },
      password: {
        hash: hashPassword,
        verify: ({ hash, password }) => checkPassword(password, hash),
      },
    },
    plugins: [startSessionPlugin],
    logger: { level: 'error' },
  });
}

export const BETTER_AUTH = Symbol('Better Auth');
export type BetterAuth = ReturnType<typeof createBetterAuth>;
