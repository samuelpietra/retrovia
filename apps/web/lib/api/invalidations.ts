import type { MutationInvalidatesConfig } from 'orval';

/**
 * What each action that changes data makes outdated. Every action must be here,
 * even when nothing gets outdated: `{ onMutations: ['signOut'], invalidates: [] }`.
 */
export const invalidations: MutationInvalidatesConfig = [
  {
    onMutations: ['signUp', 'confirmEmail', 'sendConfirmationLink'],
    invalidates: [],
  },
];
