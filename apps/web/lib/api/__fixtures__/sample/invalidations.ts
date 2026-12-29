import type { MutationInvalidatesConfig } from 'orval';

export const sampleInvalidations: MutationInvalidatesConfig = [
  { onMutations: ['createVehicle'], invalidates: ['listVehicles'] },
];
