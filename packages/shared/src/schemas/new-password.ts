import * as zod from 'zod/mini';
import { confirmationLinkSchema } from '@retrovia/shared/schemas/confirm-email';
import { signUpSchema } from '@retrovia/shared/schemas/sign-up';

export const PASSWORD_LINK_MINUTES = 60;

/** What a person who forgot the password sends to get a link. */
export const forgotPasswordSchema = zod.pick(signUpSchema, { email: true });

export const newPasswordSchema = zod.strictObject({
  token: confirmationLinkSchema.shape.token,
  password: signUpSchema.shape.password,
});

export type ForgotPassword = zod.infer<typeof forgotPasswordSchema>;
export type NewPassword = zod.infer<typeof newPasswordSchema>;
