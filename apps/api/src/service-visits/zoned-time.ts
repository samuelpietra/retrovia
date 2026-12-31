export interface ZonedTime {
  /** Such as "2026-03-10". */
  date: string;
  /** Such as "14:30". */
  time: string;
}

const DAY_MS = 86_400_000;

/** What a clock in the zone shows at that instant. */
export function fromInstant(instant: Date, timeZone: string): ZonedTime {
  const clock = readClock(instant.getTime(), timeZone);
  return { date: clock.slice(0, 10), time: clock.slice(11, 16) };
}

/**
 * The instant when a clock in the zone shows that date and time. When clocks go
 * back and show it twice, the first one. When they go forward and skip it, the
 * time moves forward with them.
 */
export function toInstant({ date, time }: ZonedTime, timeZone: string): Date {
  const typed = `${date}T${time}:00`;
  const asUtc = Date.parse(`${typed}Z`);
  const guess = (near: number) => asUtc - getOffset(near, timeZone);
  const before = guess(asUtc - DAY_MS);
  const matches = [before, guess(asUtc + DAY_MS)].filter(
    (instant) => readClock(instant, timeZone) === typed,
  );
  return new Date(matches.length ? Math.min(...matches) : before);
}

function getOffset(instant: number, timeZone: string) {
  return Date.parse(`${readClock(instant, timeZone)}Z`) - instant;
}

function readClock(instant: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone,
    calendar: 'iso8601',
    numberingSystem: 'latn',
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(instant);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;
  return `${read('year')}-${read('month')}-${read('day')}T${read('hour')}:${read('minute')}:${read('second')}`;
}
