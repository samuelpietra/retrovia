import {
  currencies,
  currencyRegions,
  type Currency,
} from '@retrovia/shared/currencies';
import type { NewCar } from '@retrovia/shared/schemas/car';

type Units = Pick<NewCar, 'distanceUnit' | 'volumeUnit' | 'currency'>;

const splitRegions = (currency: Currency) =>
  currencyRegions[currency].split(' ');

function isInRegion(timeZone: string, region: string) {
  return new Intl.Locale(`und-${region}`).getTimeZones?.()?.includes(timeZone);
}

/**
 * Where the person is, by the clock of the device. Many people outside the
 * United States use a browser in American English, so the language comes last.
 */
export function guessRegion(timeZone: string, language: string) {
  const { region } = new Intl.Locale(language).maximize();
  // Most people are here, and the search below takes a phone a moment.
  if (region && isInRegion(timeZone, region)) return region;

  return (
    currencies
      .flatMap(splitRegions)
      .find((other) => isInRegion(timeZone, other)) ?? region
  );
}

/** The person changes them in the settings. */
export function getLocalUnits(region = ''): Units {
  return {
    distanceUnit: ['US', 'GB'].includes(region) ? 'mile' : 'kilometer',
    volumeUnit: region === 'US' ? 'gallon' : 'liter',
    currency:
      currencies.find((currency) => splitRegions(currency).includes(region)) ??
      'USD',
  };
}

export function guessUnits() {
  const { timeZone } = new Intl.DateTimeFormat().resolvedOptions();
  return getLocalUnits(guessRegion(timeZone, navigator.language));
}
