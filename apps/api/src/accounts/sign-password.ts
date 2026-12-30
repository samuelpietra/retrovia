import { createHmac } from 'node:crypto';
import { requireEnv } from '../config/require-env.js';

/**
 * The browser that signs up keeps this until the email is confirmed. Another
 * sign-up for the same address changes the password, so this stops matching.
 */
export function signPassword(passwordHash: string): string {
  return createHmac('sha256', requireEnv('BETTER_AUTH_SECRET'))
    .update(`sign-up:${passwordHash}`)
    .digest('base64url');
}
