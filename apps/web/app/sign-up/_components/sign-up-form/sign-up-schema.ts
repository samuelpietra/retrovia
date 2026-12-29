import * as zod from 'zod/mini';
import { SignUpBody } from '@/lib/api/generated/schemas';

// What every keyboard has: no space, no accented letter, no emoji.
const PLAIN = /^[!-~]*$/;

export function isPlain(text: string) {
  return PLAIN.test(text);
}

export const signUpSchema = zod.extend(SignUpBody, {
  password: SignUpBody.shape.password.check(zod.refine(isPlain)),
});
