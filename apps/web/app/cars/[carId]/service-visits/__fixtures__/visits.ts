import type { ServiceVisit } from '@retrovia/shared/schemas/service-visit';

export const visit: ServiceVisit = {
  id: '01941f29-7c00-7000-8000-000000000011',
  date: '2026-12-22',
  time: '14:30',
  timeZone: 'America/Sao_Paulo',
  odometer: { value: 88104, unit: 'kilometer' },
  shop: 'Oficina do Beto',
  address: 'Rua dos Mecânicos, 120',
  notes: 'Brakes next time\nAsk for Beto',
  laborCost: 180,
  items: [
    {
      service: 'tires',
      positions: ['front_left', 'front_right', 'spare'],
      detail: 'Pirelli',
      cost: 520,
    },
    { service: 'brake_discs', positions: [], detail: null, cost: null },
    { service: 'battery', positions: [], detail: null, cost: 0 },
    {
      service: { group: 'other', name: 'Para-choque' },
      positions: [],
      detail: null,
      cost: null,
    },
  ],
  total: 700,
};

export const oldVisit: ServiceVisit = {
  id: '01941f29-7c00-7000-8000-000000000012',
  date: '2024-12-01',
  time: null,
  timeZone: 'America/Sao_Paulo',
  odometer: { value: 62834, unit: 'kilometer' },
  shop: null,
  address: null,
  notes: null,
  laborCost: null,
  items: [{ service: 'brake_fluid', positions: [], detail: null, cost: null }],
  total: null,
};
