import { afterEach, expect, test, vi } from 'vitest';
import { newCarSchema } from '../car.js';

const car = {
  make: 'Volkswagen',
  model: 'Fox',
  yearBuilt: 2017,
  modelYear: 2018,
  odometer: { value: 88_104, unit: 'kilometer' },
  fuel: 'flex',
  distanceUnit: 'kilometer',
  volumeUnit: 'liter',
  currency: 'BRL',
};

afterEach(() => {
  vi.useRealTimers();
});

function accepts(change: object) {
  return newCarSchema.safeParse({ ...car, ...change }).success;
}

test.each([
  [{}, true],
  [{ make: 'Lindinho' }, true],
  [{ make: ' ' }, false],
  [{ make: 'a'.repeat(40) }, true],
  [{ make: 'a'.repeat(41) }, false],
  [{ model: 'Fox\u0000' }, false],
  [{ version: '' }, true],
  [{ version: 'a'.repeat(61) }, false],
  [{ yearBuilt: 1885, modelYear: 1885 }, false],
  [{ modelYear: 2016 }, false],
  [{ modelYear: 2017 }, true],
  [{ modelYear: 2019 }, false],
  [{ odometer: { value: 0, unit: 'kilometer' } }, true],
  [{ odometer: { value: 9_999_999, unit: 'mile' } }, true],
  [{ odometer: { value: 10_000_000, unit: 'mile' } }, false],
  [{ odometer: { value: -1, unit: 'kilometer' } }, false],
  [{ odometer: { value: 10.5, unit: 'kilometer' } }, false],
  [{ odometer: { value: 88_104 } }, false],
  [{ odometer: 88_104 }, false],
  [{ fuel: 'coal' }, false],
  [{ currency: 'XYZ' }, false],
  [{ owner: 'someone' }, false],
])('the car with %j passes: %s', (change, accepted) => {
  expect(accepts(change)).toBe(accepted);
});

// Brazil, India, Germany, North Carolina, Saudi Arabia and one that isn't a plate.
test.each([
  ['RTV1A23', true],
  ['MH 12 AB 1234', true],
  ['ÖHR-AB 123', true],
  ['A&3@C', true],
  ['أ ب ج 1234', true],
  ['', true],
  ['--', false],
  ['A'.repeat(15), true],
  ['A'.repeat(16), false],
  // In capitals, it has 16.
  ['ß'.repeat(8), false],
])('the plate "%s" passes: %s', (plate, accepted) => {
  expect(accepts({ plate })).toBe(accepted);
});

test('cleans up what people type', () => {
  expect(
    newCarSchema.parse({ ...car, make: ' Fiat ', plate: ' rtv1a23 ' }),
  ).toMatchObject({ make: 'Fiat', plate: 'RTV1A23' });
});

test('a new year starts first on the other side of the world', () => {
  vi.useFakeTimers({ now: new Date('2026-12-31T09:59:59Z') });
  expect(accepts({ yearBuilt: 2027, modelYear: 2027 })).toBe(false);

  vi.setSystemTime(new Date('2026-12-31T10:00:00Z'));
  expect(accepts({ yearBuilt: 2027, modelYear: 2028 })).toBe(true);
});
