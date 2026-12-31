import { expect, test } from 'vitest';
import { fromInstant, toInstant } from '../zoned-time.js';

test.each([
  ['2026-12-31', '23:30', 'America/Sao_Paulo', '2027-01-01T02:30:00.000Z'],
  ['2026-12-31', '14:00', 'America/Campo_Grande', '2026-12-31T18:00:00.000Z'],
  ['2026-03-10', '00:00', 'Asia/Kolkata', '2026-03-09T18:30:00.000Z'],
  ['2026-03-10', '09:05', 'UTC', '2026-03-10T09:05:00.000Z'],
  // Summer and winter in the same zone.
  ['2026-07-01', '12:00', 'America/New_York', '2026-07-01T16:00:00.000Z'],
  ['2026-01-01', '12:00', 'America/New_York', '2026-01-01T17:00:00.000Z'],
  // An hour before the clocks go forward, and an hour after.
  ['2026-03-08', '01:30', 'America/New_York', '2026-03-08T06:30:00.000Z'],
  ['2026-03-08', '03:30', 'America/New_York', '2026-03-08T07:30:00.000Z'],
  // It happens twice that night.
  ['2026-11-01', '01:30', 'America/New_York', '2026-11-01T05:30:00.000Z'],
])('%s %s in %s is %s, and back', (date, time, timeZone, instant) => {
  expect(toInstant({ date, time }, timeZone).toISOString()).toBe(instant);
  expect(fromInstant(new Date(instant), timeZone)).toEqual({ date, time });
});

test('a time that the clocks skip moves forward with them', () => {
  const skipped = { date: '2026-03-08', time: '02:30' };

  expect(
    fromInstant(toInstant(skipped, 'America/New_York'), 'America/New_York'),
  ).toEqual({ date: '2026-03-08', time: '03:30' });
});

test('a day that starts at 1 in the morning is still that day', () => {
  const day = { date: '2018-11-04', time: '00:00' };

  expect(
    fromInstant(toInstant(day, 'America/Sao_Paulo'), 'America/Sao_Paulo'),
  ).toEqual({ date: '2018-11-04', time: '01:00' });
});

test('an old date, from before time zones, comes back as typed', () => {
  const old = { date: '1886-01-29', time: '10:00' };

  expect(
    fromInstant(toInstant(old, 'America/Sao_Paulo'), 'America/Sao_Paulo'),
  ).toEqual(old);
});
