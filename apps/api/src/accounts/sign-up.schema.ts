import {
  COMMON_PASSWORD,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  signUpSchema as sharedSchema,
} from '@retrovia/shared/schemas/sign-up';
import * as zod from 'zod/mini';
import { isCommonPassword } from './password/common-passwords.js';

const { email, password } = sharedSchema.shape;

/** The rules the screen checks too, plus the one only the API can check. */
export const signUpSchema = zod.extend(sharedSchema, {
  email: email.check(zod.meta({ example: 'driver@example.com' })),
  password: password.check(
    zod.refine((text) => !isCommonPassword(text), {
      error: 'One of the most used passwords',
      params: { code: COMMON_PASSWORD },
    }),
    zod.meta({
      description: `${PASSWORD_MIN_LENGTH} to ${PASSWORD_MAX_LENGTH} letters without accents, digits and symbols. The most used passwords are refused.`,
      example: 'green-fox-in-the-garage',
    }),
  ),
});
