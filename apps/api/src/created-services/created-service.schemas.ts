import {
  savedServiceSchema as sharedSavedServiceSchema,
  type SavedService,
} from '@retrovia/shared/schemas/service-visit';
import * as zod from 'zod/mini';

/** The shared rules, with an example for the docs. */
export const savedServiceSchema = sharedSavedServiceSchema.check(
  zod.meta({
    id: 'SavedService',
    description:
      '`split` is how the part splits across the car, from the last time a position was given.',
    example: {
      group: 'other',
      name: 'Para-choque',
      split: 'axle',
    } satisfies SavedService,
  }),
);
