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
  {
    onMutations: ['editServiceVisit'],
    invalidates: [
      'listCars',
      'getCar',
      'listServiceVisits',
      'getServiceVisit',
      'listCreatedServices',
    ],
  },
  {
    onMutations: ['deleteServiceVisit'],
    invalidates: ['listCars', 'getCar', 'listServiceVisits', 'getServiceVisit'],
  },
  // Their screens clear the whole cache: another person may be next, or the session ended.
  { onMutations: ['signIn', 'signOut', 'setPassword'], invalidates: [] },
];
