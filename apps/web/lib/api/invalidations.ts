import type { MutationInvalidatesConfig } from 'orval';

/**
 * What each action that changes data makes outdated. Every action must be here,
 * even when nothing gets outdated: `{ onMutations: ['signOut'], invalidates: [] }`.
 */
export const invalidations: MutationInvalidatesConfig = [
  {
    onMutations: [
      'signUp',
      'confirmEmail',
      'sendConfirmationLink',
      'sendPasswordLink',
    ],
    invalidates: [],
  },
  { onMutations: ['addCar'], invalidates: ['listCars'] },
  {
    onMutations: ['addServiceVisit'],
    invalidates: [
      'listCars',
      'getCar',
      'listServiceVisits',
      'listCreatedServices',
    ],
  },
  // Their screens clear the whole cache: another person may be next, or the session ended.
  { onMutations: ['signIn', 'signOut', 'setPassword'], invalidates: [] },
];
