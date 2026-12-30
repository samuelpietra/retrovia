import { createHash } from 'node:crypto';

/** For random values. What a person can guess, such as a password, needs a slow hash. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('base64url');
}
