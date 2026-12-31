import type { ServiceVisit } from '@retrovia/shared/schemas/service-visit';
import {
  type Position,
  positionsByService,
  positionsBySplit,
} from '@retrovia/shared/services';
import { useLocale, useTranslations } from 'next-intl';

type Item = Pick<ServiceVisit['items'][number], 'service' | 'positions'>;

const AXLES = {
  front: ['front_left', 'front_right'],
  rear: ['rear_left', 'rear_right'],
} as const;
const ON_WHEELS: Item['service'][] = ['tires', 'shock_absorbers'];

/** The name of a service, and where on the car it was done. */
export function useServiceText() {
  const t = useTranslations('services');
  const locale = useLocale();

  const name = (service: Item['service']) =>
    typeof service === 'object' ? service.name : t(`names.${service}`);

  function position({ service, positions }: Item) {
    if (!positions.length) return null;
    const has = (corner: Position) => positions.includes(corner);
    const wheels = positions.filter((place) => place !== 'spare');
    const axles = (['front', 'rear'] as const).filter((axle) =>
      AXLES[axle].every(has),
    );

    let places: string[];
    if (
      ON_WHEELS.includes(service) &&
      wheels.length === positionsBySplit.corner.length
    ) {
      places = [t('allWheels')];
    } else {
      // A pair next to a single corner would read as both on the same side, so
      // then every corner is named.
      const whole = axles.length > 0 && axles.length * 2 === wheels.length;
      places = (whole ? axles : wheels).map((place) => t(`positions.${place}`));
    }
    if (has('spare')) places.push(t('positions.spare'));
    return new Intl.ListFormat(locale).format(
      places.map((place, i) => (i ? place.toLocaleLowerCase(locale) : place)),
    );
  }

  return {
    name,
    position,
    /** The form asked for a position, and nobody knew it. */
    isMissingPosition: ({ service, positions }: Item) =>
      typeof service === 'string' &&
      !positions.length &&
      Boolean(positionsByService[service]?.asked),
  };
}
