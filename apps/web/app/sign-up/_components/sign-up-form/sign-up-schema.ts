import * as zod from 'zod/mini';
import { SignUpBody } from '@/lib/api/generated/schemas';

// What every keyboard has. The API's contract brings this rule after #90.
export const PLAIN_TEXT = /^[!-~]*$/;

export const signUpSchema = zod.extend(SignUpBody, {
  password: SignUpBody.shape.password.check(zod.regex(PLAIN_TEXT)),
});
