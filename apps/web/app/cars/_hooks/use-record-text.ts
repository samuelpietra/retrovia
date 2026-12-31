import type { Car } from '@retrovia/shared/schemas/car';
import type { ServiceVisit } from '@retrovia/shared/schemas/service-visit';
import { useFormatter, useLocale } from 'next-intl';

/** How a record writes its day, its time, its odometer and its costs. */
export function useRecordText() {
  const format = useFormatter();
  const locale = useLocale();

  // The date and the time are already the ones to show, so UTC only keeps them.
  const toDate = (date: string, time = '00:00') =>
    new Date(`${date}T${time}:00Z`);

  function day(date: string) {
    const parts = new Intl.DateTimeFormat(locale, {
      timeZone: 'UTC',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).formatToParts(toDate(date));
    if (locale !== 'pt-BR') return parts.map(({ value }) => value).join('');
    // "22 dez 2026", and not "22 de dez. de 2026".
    return parts
      .filter(({ type }) => type !== 'literal')
      .map(({ value }) => value.replace('.', ''))
      .join(' ');
  }

  return {
    day,
    when: ({
      date,
      time,
    }: Pick<ServiceVisit, 'date'> & { time?: string | null }) =>
      time
        ? `${day(date)}, ${format.dateTime(toDate(date, time), {
            timeZone: 'UTC',
            hour: 'numeric',
            minute: '2-digit',
          })}`
        : day(date),
    distance: ({ value, unit }: Car['odometer']) =>
      format.number(value, { style: 'unit', unit }),
    money: (amount: number, currency: Car['currency']) =>
      format.number(amount, { style: 'currency', currency }),
  };
}
