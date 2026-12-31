import { expect, test } from 'vitest';
import { getLocalUnits, guessRegion } from '../local-units';

test.each([
  ['America/Sao_Paulo', 'en-US', 'BR'],
  ['Europe/London', 'en', 'GB'],
  ['America/New_York', 'en', 'US'],
  // A clock that tells nothing leaves the language.
  ['UTC', 'pt-BR', 'BR'],
  ['UTC', 'pt', 'BR'],
])('in %s with a browser in %s, the region is %s', (zone, language, region) => {
  expect(guessRegion(zone, language)).toBe(region);
});

test.each([
  ['BR', 'kilometer', 'liter', 'BRL'],
  ['US', 'mile', 'gallon', 'USD'],
  ['GB', 'mile', 'liter', 'GBP'],
  ['PT', 'kilometer', 'liter', 'EUR'],
  ['AQ', 'kilometer', 'liter', 'USD'],
])('%s uses %s, %s and %s', (region, distanceUnit, volumeUnit, currency) => {
  expect(getLocalUnits(region)).toEqual({ distanceUnit, volumeUnit, currency });
});
