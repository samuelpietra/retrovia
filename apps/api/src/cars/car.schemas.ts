import {
  carSchema as sharedCarSchema,
  newCarSchema as sharedNewCarSchema,
  type Car,
  type NewCar,
} from '@retrovia/shared/schemas/car';
import * as zod from 'zod/mini';

const newCar = {
  make: 'Volkswagen',
  model: 'Fox',
  version: 'Connect 1.6 MSI',
  yearBuilt: 2017,
  modelYear: 2018,
  plate: 'RTV1A23',
  odometer: 88_104,
  fuel: 'flex',
  distanceUnit: 'kilometer',
  volumeUnit: 'liter',
  currency: 'BRL',
} satisfies NewCar;
const car = {
  ...newCar,
  id: '019b6c1e-7a40-7cc3-9f0e-2d5b8a1c4e6f',
} satisfies Car;

/** The shared rules, with an example for the docs. */
export const newCarSchema = sharedNewCarSchema.check(
  zod.meta({
    id: 'NewCar',
    description:
      '`odometer` is in the `distanceUnit` of the car. `modelYear` is `yearBuilt` or the next one. A plate needs a letter or a number.',
    example: newCar,
  }),
);
export const carSchema = sharedCarSchema.check(
  zod.meta({ id: 'Car', example: car }),
);
