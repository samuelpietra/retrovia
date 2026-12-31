import type { Car } from '@retrovia/shared/schemas/car';
import type { ServiceVisit } from '@retrovia/shared/schemas/service-visit';
import { useFormatter, useLocale } from 'next-intl';

type When = Pick<ServiceVisit, 'date'> & { time?: string | null };

/** How a record writes its day, its time, its odometer and its costs. */
export function useRecordText() {
  const format = useFormatter();
  const locale = useLocale();

  // The date and the time are already the ones to show, so UTC only keeps them.
  const toDate = (date: string, time = '00:00') =>
    new Date(`${date}T${time}:00Z`);

  function writeDay(date: string, year?: 'numeric') {
    const parts = new Intl.DateTimeFormat(locale, {
      timeZone: 'UTC',
      day: '2-digit',
      month: 'short',
      year,
    }).formatToParts(toDate(date));
    if (locale !== 'pt-BR') return parts.map(({ value }) => value).join('');
    // "22 dez 2026", and not "22 de dez. de 2026".
    return parts
      .filter(({ type }) => type !== 'literal')
      .map(({ value }) => value.replace('.', ''))
      .join(' ');
  }

  function writeWhen({ date, time }: When, year?: 'numeric') {
    const day = writeDay(date, year);
    if (!time) return day;
    return `${day}, ${format.dateTime(toDate(date, time), {
      timeZone: 'UTC',
      hour: 'numeric',
      minute: '2-digit',
    })}`;
  }

  return {
    day: (date: string) => writeDay(date, 'numeric'),
    when: (record: When) => writeWhen(record, 'numeric'),
    /** For a list that already says the year. */
    whenInYear: (record: When) => writeWhen(record),
    distance: ({ value, unit }: Car['odometer']) =>
      format.number(value, { style: 'unit', unit }),
    /** The odometer without its unit, and the unit, to show them apart. */
    reading: ({ value }: Car['odometer']) => format.number(value),
    unit: ({ value, unit }: Car['odometer']) =>
      new Intl.NumberFormat(locale, { style: 'unit', unit })
        .formatToParts(value)
        .find(({ type }) => type === 'unit')?.value,
    money: (amount: number, currency: Car['currency']) =>
      format.number(amount, { style: 'currency', currency }),
  };
}
