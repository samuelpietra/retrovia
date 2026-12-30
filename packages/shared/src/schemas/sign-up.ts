import * as zod from 'zod/mini';

// The longest address mail servers accept.
const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;
/** The code of the one rule only the API can check. */
export const COMMON_PASSWORD = 'common_password';
// What every keyboard has: letters without accents, digits and symbols.
const PLAIN_TEXT = /^[!-~]*$/;

export const signUpSchema = zod.strictObject({
  email: zod.email().check(zod.maxLength(EMAIL_MAX_LENGTH), zod.toLowerCase()),
  password: zod.string().check(
    // The form shows the first rule that fails.
    zod.regex(PLAIN_TEXT),
    zod.minLength(PASSWORD_MIN_LENGTH),
    zod.maxLength(PASSWORD_MAX_LENGTH),
  ),
});

export type SignUp = zod.infer<typeof signUpSchema>;
