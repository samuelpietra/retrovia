import { expect, test } from 'vitest';
import {
  editedServiceVisitSchema,
  newServiceVisitSchema,
} from '../service-visit.js';

const visit = {
  date: '2026-03-10',
  time: '14:30',
  timeZone: 'America/Sao_Paulo',
  odometer: { value: 88_104, unit: 'kilometer' },
  items: [{ service: 'oil_change', positions: [] }],
};
const bumper = { group: 'other', name: 'Para-choque' };

/** The field and the code of each problem. */
function refuse(change: object) {
  const { error } = newServiceVisitSchema.safeParse({ ...visit, ...change });
  return (error?.issues ?? []).map((issue) => [
    issue.path.join('.'),
    (issue.code === 'custom' && (issue.params?.code as string)) || issue.code,
  ]);
}

test.each([
  {},
  { time: undefined },
  { time: '00:00' },
  { timeZone: 'UTC' },
  { shop: 'Oficina do Beto', address: 'Rua dos Mecânicos, 120' },
  { shop: '', address: '' },
  { notes: 'a'.repeat(500) },
  { laborCost: 0.5 },
])('accepts a visit with %j', (change) => {
  expect(refuse(change)).toEqual([]);
});

test.each([
  [{ date: '2026-02-30' }, 'date', 'invalid_format'],
  [{ date: '10/03/2026' }, 'date', 'invalid_format'],
  [{ date: '0026-03-10' }, 'date', 'wrong_date'],
  [{ date: '9999-12-31' }, 'date', 'wrong_date'],
  [{ date: undefined }, 'date', 'invalid_type'],
  [{ time: '24:00' }, 'time', 'invalid_format'],
  [{ time: '14:30:15' }, 'time', 'invalid_format'],
  [{ timeZone: 'America/Atlantis' }, 'timeZone', 'wrong_time_zone'],
  [{ timeZone: '-03:00' }, 'timeZone', 'wrong_time_zone'],
  [{ odometer: { value: -1, unit: 'mile' } }, 'odometer.value', 'too_small'],
  [{ shop: 'a'.repeat(81) }, 'shop', 'too_big'],
  [{ shop: ' ', address: 'Rua A' }, 'address', 'address_without_shop'],
  [{ notes: 'a'.repeat(501) }, 'notes', 'too_big'],
  [{ notes: 'a\u0000' }, 'notes', 'invalid_format'],
  [{ laborCost: 0 }, 'laborCost', 'too_small'],
  [{ items: [] }, 'items', 'too_small'],
  [{ carId: 'someone' }, '', 'unrecognized_keys'],
])('refuses a visit with %j', (change, field, code) => {
  expect(refuse(change)).toEqual([[field, code]]);
});

test.each([
  [{ service: 'tires', positions: [] }],
  [{ service: 'tires', positions: ['front_left', 'spare'] }],
  [{ service: 'brake_discs', positions: ['front', 'rear'] }],
  [{ service: bumper, positions: [] }],
  [{ service: bumper, positions: ['rear'] }],
  [{ service: 'battery', positions: [], detail: 'Moura', cost: 0 }],
  [{ service: 'battery', positions: [], cost: 236.69 }],
])('accepts the service %j', (item) => {
  expect(refuse({ items: [item] })).toEqual([]);
});

test.each([
  [{ service: 'engine_swap', positions: [] }, 'service', 'invalid_union'],
  [{ service: 'battery' }, 'positions', 'invalid_type'],
  [{ service: 'battery', positions: ['front'] }, 'positions', 'wrong_position'],
  [
    { service: 'brake_pads', positions: ['front_left'] },
    'positions',
    'wrong_position',
  ],
  [
    { service: 'tires', positions: ['spare', 'spare'] },
    'positions',
    'wrong_position',
  ],
  [
    { service: bumper, positions: ['front', 'left'] },
    'positions',
    'wrong_position',
  ],
  [{ service: bumper, positions: ['spare'] }, 'positions', 'wrong_position'],
  [
    { service: { ...bumper, name: ' ' }, positions: [] },
    'service.name',
    'too_small',
  ],
  [
    { service: { ...bumper, name: 'a'.repeat(41) }, positions: [] },
    'service.name',
    'too_big',
  ],
  [{ service: 'battery', positions: [], cost: -1 }, 'cost', 'too_small'],
  [
    { service: 'battery', positions: [], cost: 1.0001 },
    'cost',
    'not_multiple_of',
  ],
  [
    { service: 'battery', positions: [], detail: 'a'.repeat(61) },
    'detail',
    'too_big',
  ],
])('refuses the service %j', (item, field, code) => {
  expect(refuse({ items: [item] })).toEqual([[`items.0.${field}`, code]]);
});

const at = (service: unknown, ...positions: string[]) => ({
  service,
  positions,
});

test.each([
  [[at('tires', 'front_left'), at('tires', 'front_right')], []],
  [[at('tires', 'front_left'), at('tires')], []],
  [[at(bumper, 'front'), at(bumper, 'rear')], []],
  [[at(bumper), at({ ...bumper, group: 'electrical' })], []],
  [[at('oil_change'), at('air_filter'), at('oil_change')], [2]],
  [[at('tires', 'front_left', 'spare'), at('tires', 'spare')], [1]],
  [[at(bumper), at({ ...bumper, name: ' PARA-CHOQUE ' })], [1]],
])('in %j, the repeated ones are %j', (items, repeated) => {
  expect(refuse({ items })).toEqual(
    repeated.map((index) => [`items.${index}.positions`, 'repeated_service']),
  );
});

test('too many positions are one problem, not one for each', () => {
  const items = [{ service: 'tires', positions: Array(1_000).fill(0) }];
  expect(refuse({ items })).toEqual([['items.0.positions', 'too_big']]);
});

test('notes keep their lines, and only them', () => {
  expect(
    newServiceVisitSchema.parse({ ...visit, notes: ' one\r\ntwo\n ' }).notes,
  ).toBe('one\ntwo');
  expect(refuse({ shop: 'one\ntwo' })).toEqual([['shop', 'invalid_format']]);
});

test('an edit follows the same rules, without the time zone', () => {
  const { timeZone, ...edited } = visit;
  const accepts = (change: object) =>
    editedServiceVisitSchema.safeParse({ ...edited, ...change }).success;

  expect(accepts({})).toBe(true);
  expect(accepts({ timeZone })).toBe(false);
  expect(accepts({ address: 'Rua A' })).toBe(false);
  expect(accepts({ items: [...visit.items, ...visit.items] })).toBe(false);
});
