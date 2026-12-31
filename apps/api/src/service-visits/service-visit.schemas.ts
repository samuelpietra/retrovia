import {
  editedServiceVisitSchema as sharedEditedServiceVisitSchema,
  type EditedServiceVisit,
  newServiceVisitSchema as sharedNewServiceVisitSchema,
  type NewServiceVisit,
  serviceVisitSchema as sharedServiceVisitSchema,
  type ServiceVisit,
} from '@retrovia/shared/schemas/service-visit';
import * as zod from 'zod/mini';

const editedServiceVisit = {
  date: '2026-12-22',
  time: '14:30',
  odometer: { value: 88_104, unit: 'kilometer' },
  shop: 'Oficina do Beto',
  address: 'Rua dos Mecânicos, 120',
  notes: 'Check the brakes next time',
  laborCost: 180,
  items: [
    {
      service: 'tires',
      positions: ['rear_left'],
      detail: 'Pirelli 195/55 R15',
      cost: 520,
    },
    {
      service: { group: 'other', name: 'Para-choque' },
      positions: ['front'],
      detail: 'Paint',
      cost: 0,
    },
  ],
} satisfies EditedServiceVisit;
const newServiceVisit = {
  ...editedServiceVisit,
  timeZone: 'America/Sao_Paulo',
} satisfies NewServiceVisit;
const serviceVisit = {
  ...newServiceVisit,
  id: '019b6c1e-7a40-7cc3-9f0e-2d5b8a1c4e6f',
  total: 700,
} satisfies ServiceVisit;

/** The shared rules, with an example for the docs. */
export const newServiceVisitSchema = sharedNewServiceVisitSchema.check(
  zod.meta({
    id: 'NewServiceVisit',
    description:
      'Leave out what nobody knows, such as `time` or a `cost`: a cost of zero means free. `date` and `time` are what a clock in `timeZone` showed. A `service` is a ready-made one, or the group and the name of one that the person created. The same service only repeats in other `positions`.',
    example: newServiceVisit,
  }),
);
export const editedServiceVisitSchema = sharedEditedServiceVisitSchema.check(
  zod.meta({
    id: 'EditedServiceVisit',
    description:
      'The whole visit, as in `NewServiceVisit`: what is left out becomes unknown. There is no `timeZone`, because `date` and `time` stay in the one of the visit.',
    example: editedServiceVisit,
  }),
);
export const serviceVisitSchema = sharedServiceVisitSchema.check(
  zod.meta({
    id: 'ServiceVisit',
    description:
      '`date` and `time` are already in the time zone of the visit, and `odometer` in the unit of the car. There is nothing left to convert. What is `null` was not given. `total` is the sum of the costs that are known.',
    example: serviceVisit,
  }),
);
