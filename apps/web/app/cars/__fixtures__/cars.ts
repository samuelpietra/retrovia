import type { Car } from '@retrovia/shared/schemas/car';

export const fox: Car = {
  id: '01941f29-7c00-7000-8000-000000000001',
  make: 'Volkswagen',
  model: 'Fox',
  version: 'Connect 1.6',
  yearBuilt: 2017,
  modelYear: 2018,
  plate: 'RTV1A23',
  odometer: { value: 88104, unit: 'kilometer' },
  fuel: 'flex',
  distanceUnit: 'kilometer',
  volumeUnit: 'liter',
  currency: 'BRL',
};

export const mustang: Car = {
  id: '01941f29-7c00-7000-8000-000000000002',
  make: 'Ford',
  model: 'Mustang',
  version: null,
  yearBuilt: 1967,
  modelYear: 1967,
  plate: null,
  odometer: { value: 50000, unit: 'mile' },
  fuel: 'gasoline',
  distanceUnit: 'mile',
  volumeUnit: 'gallon',
  currency: 'USD',
};
