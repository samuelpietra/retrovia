import * as zod from 'zod/mini';
import { currencies } from '@retrovia/shared/currencies';

export const NAME_MAX_LENGTH = 40;
export const VERSION_MAX_LENGTH = 60;
export const PLATE_MAX_LENGTH = 15;
export const ODOMETER_MAX = 9_999_999;
// The year of the first car.
export const YEAR_BUILT_MIN = 1886;
/** The code for a year built that hasn't come yet, or a model year that isn't it or the next one. */
export const WRONG_YEAR = 'wrong_year';

export const fuels = ['gasoline', 'ethanol', 'flex', 'diesel'] as const;
/** The names that Intl gives to the units. */
export const distanceUnits = ['kilometer', 'mile'] as const;
export const volumeUnits = ['liter', 'gallon'] as const;

// PostgreSQL can't store one of these, the empty byte.
const NO_CONTROL_CHARACTERS = /^\P{Cc}*$/u;

const text = (maxLength: number) =>
  zod
    .string()
    .check(
      zod.trim(),
      zod.maxLength(maxLength),
      zod.regex(NO_CONTROL_CHARACTERS),
    );
const name = text(NAME_MAX_LENGTH).check(zod.minLength(1));

/** The year is already the next one in part of the world before it is here. */
export function getLatestYear(now = new Date()): number {
  const HOURS_AHEAD = 14;
  return new Date(now.getTime() + HOURS_AHEAD * 3_600_000).getUTCFullYear();
}

const fields = zod.strictObject({
  make: name,
  model: name,
  version: zod.optional(text(VERSION_MAX_LENGTH)),
  yearBuilt: zod.int().check(
    zod.minimum(YEAR_BUILT_MIN),
    zod.refine((year) => year <= getLatestYear(), {
      params: { code: WRONG_YEAR },
    }),
  ),
  modelYear: zod.int(),
  plate: zod.optional(
    zod.string().check(
      zod.trim(),
      // Before the length, because some letters become two in capitals.
      zod.toUpperCase(),
      zod.maxLength(PLATE_MAX_LENGTH),
      zod.regex(NO_CONTROL_CHARACTERS),
      // Empty, or with a letter or a number of any alphabet.
      zod.regex(/^$|[\p{L}\p{N}]/u),
    ),
  ),
  odometer: zod.strictObject({
    value: zod.int().check(zod.minimum(0), zod.maximum(ODOMETER_MAX)),
    unit: zod.enum(distanceUnits),
  }),
  fuel: zod.enum(fuels),
  /** Only how to show distances. Each one comes with its own unit. */
  distanceUnit: zod.enum(distanceUnits),
  volumeUnit: zod.enum(volumeUnits),
  // A list this long gets a name, so the API docs have it once.
  currency: zod.enum(currencies).check(zod.meta({ id: 'Currency' })),
});

/** What a person sends to add a car. */
export const newCarSchema = fields.check(
  zod.refine(
    ({ yearBuilt, modelYear }) =>
      [yearBuilt, yearBuilt + 1].includes(modelYear),
    {
      path: ['modelYear'],
      params: { code: WRONG_YEAR },
    },
  ),
);

export const carSchema = zod.extend(fields, {
  id: zod.uuid(),
  version: zod.nullable(zod.string()),
  plate: zod.nullable(zod.string()),
});

export type NewCar = zod.infer<typeof newCarSchema>;
export type Car = zod.infer<typeof carSchema>;
