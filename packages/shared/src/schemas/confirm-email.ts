import * as zod from 'zod/mini';

export const CONFIRMATION_LINK_HOURS = 24;

const accountId = zod.uuid();

/** Both values come from the link in the email. */
export const confirmEmailSchema = zod.strictObject({
  accountId,
  token: zod.string().check(zod.maxLength(100)),
});

export const newConfirmationLinkSchema = zod.strictObject({ accountId });

export type ConfirmEmail = zod.infer<typeof confirmEmailSchema>;
export type NewConfirmationLink = zod.infer<typeof newConfirmationLinkSchema>;
