import * as zod from 'zod/mini';

export const CONFIRMATION_LINK_HOURS = 24;

/** All that the link in the email has. Expired, it can still ask for another. */
export const confirmationLinkSchema = zod.strictObject({
  token: zod.string().check(zod.maxLength(100), zod.regex(/^[\w-]*$/)),
});

export type ConfirmationLink = zod.infer<typeof confirmationLinkSchema>;
