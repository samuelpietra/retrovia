import type { Car } from '@retrovia/shared/schemas/car';

type Distance = Car['odometer'];

const KILOMETERS: Record<Distance['unit'], number> = {
  kilometer: 1,
  mile: 1.609344,
};

/**
 * What the database keeps: kilometers with 3 decimal places. 50 km is "50.000",
 * which is fifty, and 50,000 mi is "80467.200". The places are there for miles:
 * from whole kilometers, the distance between two readings can be a mile off.
 */
export function toKilometers({ value, unit }: Distance) {
  return (value * KILOMETERS[unit]).toFixed(3);
}

export function fromKilometers(
  kilometers: number,
  unit: Distance['unit'],
): Distance {
  return { value: Math.round(kilometers / KILOMETERS[unit]), unit };
}
