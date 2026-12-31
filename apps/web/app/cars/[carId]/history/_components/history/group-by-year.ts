import type { ServiceVisit } from '@retrovia/shared/schemas/service-visit';

const YEAR_LENGTH = 4;

/** Each year with its visits, in the order they came. */
export function groupByYear(visits: ServiceVisit[]) {
  // Not Map.groupBy: some of the browsers that Next supports don't have it.
  const years = new Map<string, ServiceVisit[]>();
  for (const visit of visits) {
    const year = visit.date.slice(0, YEAR_LENGTH);
    years.set(year, [...(years.get(year) ?? []), visit]);
  }
  return [...years];
}
