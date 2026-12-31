import type { Car } from '@retrovia/shared/schemas/car';

const KILOMETERS: Record<Car['distanceUnit'], number> = {
  kilometer: 1,
  mile: 1.609344,
};

/** The database keeps 3 decimal places, so every whole number comes back as typed. */
export function toKilometers(distance: number, unit: Car['distanceUnit']) {
  return (distance * KILOMETERS[unit]).toFixed(3);
}

export function fromKilometers(distance: number, unit: Car['distanceUnit']) {
  return Math.round(distance / KILOMETERS[unit]);
}
