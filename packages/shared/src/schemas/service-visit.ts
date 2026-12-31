import * as zod from 'zod/mini';
import { odometerSchema } from '@retrovia/shared/schemas/car';
import { text, textWithLines } from '@retrovia/shared/schemas/text';
import {
  getServiceNameKey,
  getSplit,
  type Position,
  positions,
  positionsByService,
  serviceGroups,
  services,
  splits,
} from '@retrovia/shared/services';

export const SERVICE_NAME_MAX_LENGTH = 40;
export const SERVICE_DETAIL_MAX_LENGTH = 60;
export const SHOP_MAX_LENGTH = 80;
export const ADDRESS_MAX_LENGTH = 120;
export const NOTES_MAX_LENGTH = 500;
export const SERVICES_MAX = 50;
// Room for the currencies with the most zeros.
export const COST_MAX = 999_999_999;
// The year of the first car.
export const VISIT_DATE_MIN = '1886-01-01';
// Far enough for any visit, and before the years that a Date can't convert.
export const VISIT_DATE_MAX = '2100-12-31';

/** The code for a date before the first car, or too far ahead to be real. */
export const WRONG_DATE = 'wrong_date';
export const WRONG_TIME_ZONE = 'wrong_time_zone';
export const ADDRESS_WITHOUT_SHOP = 'address_without_shop';
/** The code for a position that this service doesn't have. */
export const WRONG_POSITION = 'wrong_position';
/** The code for a service that is already in the visit, in the same position. */
export const REPEATED_SERVICE = 'repeated_service';

const cost = zod
  .number()
  .check(zod.minimum(0), zod.maximum(COST_MAX), zod.multipleOf(0.001));

export const createdServiceSchema = zod.strictObject({
  group: zod.enum(serviceGroups).check(zod.meta({ id: 'ServiceGroup' })),
  name: text(SERVICE_NAME_MAX_LENGTH).check(zod.minLength(1)),
});

const itemSchema = zod.strictObject({
  /** A ready-made service, or the group and the name of one that the person created. */
  service: zod.union([
    zod.enum(services).check(zod.meta({ id: 'Service' })),
    createdServiceSchema,
  ]),
  /** Empty when the service has none, or when nobody knows it. */
  positions: zod
    .array(zod.enum(positions).check(zod.meta({ id: 'Position' })))
    .check(zod.maxLength(positions.length)),
  detail: zod.optional(text(SERVICE_DETAIL_MAX_LENGTH)),
  /** Missing when nobody knows it. Zero means free. */
  cost: zod.optional(cost),
});

const newItemSchema = itemSchema.check(
  zod.refine(({ service, positions }) => canBeAt(service, positions), {
    path: ['positions'],
    params: { code: WRONG_POSITION },
  }),
);

const fields = zod.strictObject({
  date: zod.iso.date({ abort: true }).check(
    zod.refine((date) => date >= VISIT_DATE_MIN && date <= VISIT_DATE_MAX, {
      params: { code: WRONG_DATE },
    }),
  ),
  /** Missing when nobody knows it. */
  time: zod.optional(zod.iso.time({ precision: -1 })),
  /** Where the date and the time were read. */
  timeZone: zod
    .string()
    .check(zod.refine(isTimeZone, { params: { code: WRONG_TIME_ZONE } })),
  odometer: odometerSchema,
  shop: zod.optional(text(SHOP_MAX_LENGTH)),
  address: zod.optional(text(ADDRESS_MAX_LENGTH)),
  notes: zod.optional(textWithLines(NOTES_MAX_LENGTH)),
  /** One amount for the whole visit, apart from the cost of each service. */
  laborCost: zod.optional(cost.check(zod.positive())),
  items: zod
    .array(newItemSchema)
    .check(zod.minLength(1), zod.maxLength(SERVICES_MAX)),
});

const editedFields = zod.omit(fields, { timeZone: true });
type EditedFields = zod.infer<typeof editedFields>;

const addressHasShop = zod.refine<EditedFields>(
  ({ shop, address }) => !address || Boolean(shop),
  { path: ['address'], params: { code: ADDRESS_WITHOUT_SHOP } },
);
const noRepeatedService = zod.check<EditedFields>(({ value, issues }) => {
  for (const index of findRepeated(value.items)) {
    issues.push({
      code: 'custom',
      input: value.items[index],
      path: ['items', index, 'positions'],
      params: { code: REPEATED_SERVICE },
    });
  }
});

/** What a person sends to log a visit. */
export const newServiceVisitSchema = fields.check(
  addressHasShop,
  noRepeatedService,
);
/** What a person sends to edit one. It stays in the time zone where it was logged. */
export const editedServiceVisitSchema = editedFields.check(
  addressHasShop,
  noRepeatedService,
);

export const serviceVisitSchema = zod.extend(fields, {
  id: zod.uuid(),
  time: zod.nullable(zod.string()),
  shop: zod.nullable(zod.string()),
  address: zod.nullable(zod.string()),
  notes: zod.nullable(zod.string()),
  laborCost: zod.nullable(zod.number()),
  items: zod.array(
    zod.extend(itemSchema, {
      detail: zod.nullable(zod.string()),
      cost: zod.nullable(zod.number()),
    }),
  ),
  /** Empty when no cost is known. */
  total: zod.nullable(zod.number()),
});

/** A service that the person created, as the form offers it. */
export const savedServiceSchema = zod.extend(createdServiceSchema, {
  /** How the part splits, from the last time a position was given. */
  split: zod.nullable(zod.enum(splits).check(zod.meta({ id: 'Split' }))),
});

export type NewServiceVisit = zod.infer<typeof newServiceVisitSchema>;
export type EditedServiceVisit = zod.infer<typeof editedServiceVisitSchema>;
export type NewServiceItem = NewServiceVisit['items'][number];
export type ServiceVisit = zod.infer<typeof serviceVisitSchema>;
export type SavedService = zod.infer<typeof savedServiceSchema>;

function isTimeZone(name: string) {
  // Intl also takes an offset, which knows nothing about daylight saving time.
  if (!/^[A-Z]/i.test(name)) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

function canBeAt(
  service: NewServiceItem['service'],
  chosen: readonly Position[],
) {
  if (!chosen.length) return true;
  if (new Set(chosen).size < chosen.length) return false;
  if (typeof service === 'object') return getSplit(chosen) !== undefined;
  const { options } = positionsByService[service] ?? {};
  return chosen.every((position) => options?.includes(position));
}

/** One for each position. Two items with one in common did the same work. */
export function getWorkKeys({
  service,
  positions,
}: Pick<NewServiceItem, 'service' | 'positions'>): string[] {
  const name =
    typeof service === 'object'
      ? `${service.group}:${getServiceNameKey(service.name)}`
      : service;
  const places = positions.length ? positions : ['none'];
  return places.map((place) => `${place}:${name}`);
}

/** The items whose service came before, in one of the same positions or also in none. */
function findRepeated(items: readonly NewServiceItem[]) {
  const seen = new Set<string>();
  return items.flatMap((item, index) => {
    const keys = getWorkKeys(item);
    const repeated = keys.some((key) => seen.has(key));
    keys.forEach((key) => seen.add(key));
    return repeated ? [index] : [];
  });
}
