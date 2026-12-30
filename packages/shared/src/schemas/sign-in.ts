import * as zod from 'zod/mini';
import { signUpSchema } from '@retrovia/shared/schemas/sign-up';

/** The rules of a new password don't apply: an account may be older than them. */
export const signInSchema = zod.strictObject({
  email: signUpSchema.shape.email,
  password: zod.string().check(zod.minLength(1)),
});

export type SignIn = zod.infer<typeof signInSchema>;
