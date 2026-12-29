import * as zod from 'zod/mini';
import { SignUpBody } from '@/lib/api/generated/schemas';

// What every keyboard has: no space, no accented letter, no emoji.
const PLAIN = /^[!-~]*$/;

export function isPlain(text: string) {
  return PLAIN.test(text);
}

// The longest address that mail servers take, and the longest part before the @.
const EMAIL_MAX_LENGTH = 254;
const EMAIL_NAME_MAX_LENGTH = 64;

export function isShortEnough(email: string) {
  return (
    email.length <= EMAIL_MAX_LENGTH &&
    email.lastIndexOf('@') <= EMAIL_NAME_MAX_LENGTH
  );
}

export const signUpSchema = zod.extend(SignUpBody, {
  email: SignUpBody.shape.email.check(zod.refine(isShortEnough)),
  password: SignUpBody.shape.password.check(zod.refine(isPlain)),
});
