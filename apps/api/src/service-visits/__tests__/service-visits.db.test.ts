import { HttpStatus, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { services } from '@retrovia/shared/services';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createTestDatabase } from '../../__fixtures__/database/databases.js';
import { AppModule } from '../../app.module.js';
import { AuthService } from '../../auth/auth.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const fox = {
  make: 'Volkswagen',
  model: 'Fox',
  yearBuilt: 2017,
  modelYear: 2018,
  odometer: { value: 80_000, unit: 'kilometer' },
  fuel: 'flex',
  distanceUnit: 'kilometer',
  volumeUnit: 'liter',
  currency: 'BRL',
};
const oil = { service: 'oil_change', positions: [], cost: 310 };
const bumper = { group: 'other', name: 'Para-choque' };
const visit = {
  date: '2026-12-22',
  time: '14:30',
  timeZone: 'America/Sao_Paulo',
  odometer: { value: 88_104, unit: 'kilometer' },
  items: [oil],
};
const NO_SUCH_ID = '019b0000-0000-7000-8000-000000000000';

interface Answer {
  id: string;
  errors: unknown;
}

let app: INestApplication;
let prisma: PrismaService;

beforeEach(async () => {
  vi.stubEnv('DATABASE_URL', await createTestDatabase());
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  app = module.createNestApplication({ logger: false });
  await app.listen(0);
  prisma = app.get(PrismaService);
});

afterEach(async () => {
  await app.close();
  vi.unstubAllEnvs();
});

/** A person who is signed in and has a car. */
async function signIn(email: string, car: object = {}) {
  const { id: accountId } = await prisma.user.create({
    data: { email, emailVerified: true },
  });
  const cookies = await app.get(AuthService).startSession(accountId);
  const Cookie = cookies.map((cookie) => cookie.split(';')[0]).join('; ');

  async function send(method: string, path: string, body?: object) {
    const response = await fetch((await app.getUrl()) + path, {
      method,
      headers: { 'Content-Type': 'application/json', Cookie },
      body: body && JSON.stringify(body),
    });
    return {
      status: response.status as HttpStatus,
      body: (await response.json()) as Answer,
    };
  }
  const addCar = (change: object) =>
    send('POST', '/cars', { ...fox, ...change });
  const { body } = await addCar(car);
  const visits = (carId = body.id) => `/cars/${carId}/service-visits`;
  return {
    accountId,
    carId: body.id,
    addCar,
    add: (change: object = {}, carId?: string) =>
      send('POST', visits(carId), { ...visit, ...change }),
    list: (carId?: string) => send('GET', visits(carId)),
    open: (id: string, carId?: string) => send('GET', `${visits(carId)}/${id}`),
    openCar: () => send('GET', `/cars/${body.id}`),
    listCars: () => send('GET', '/cars'),
    listCreated: () => send('GET', '/created-services'),
  };
}

test('a visit with three services comes back as it was typed', async () => {
  const ana = await signIn('ana@example.com');
  const typed = {
    ...visit,
    shop: 'Oficina do Beto',
    address: 'Rua dos Mecânicos, 120',
    notes: 'Brakes next time\nAsk for Beto',
    laborCost: 180.1,
    items: [
      { ...oil, detail: 'Motul 10W30', cost: 236.69 },
      {
        service: 'tires',
        positions: ['rear_left', 'spare'],
        detail: 'Pirelli',
        cost: 520.2,
      },
      { service: bumper, positions: ['front'], detail: 'Paint', cost: 0 },
    ],
  };

  const { status, body } = await ana.add(typed);

  expect(status).toBe(HttpStatus.CREATED);
  expect(body).toEqual({
    ...typed,
    id: expect.any(String) as string,
    total: 936.99,
  });
  expect((await ana.list()).body).toEqual([body]);
  expect(await ana.open(body.id)).toEqual({ status: HttpStatus.OK, body });
});

test('what nobody knows is not zero', async () => {
  const ana = await signIn('ana@example.com');
  const unknown = { service: 'battery', positions: [] };

  const { body } = await ana.add({ time: undefined, items: [unknown] });

  expect(body).toMatchObject({
    time: null,
    shop: null,
    address: null,
    notes: null,
    laborCost: null,
    items: [{ ...unknown, detail: null, cost: null }],
    total: null,
  });
  const costs = [
    [{ items: [unknown, { ...oil, cost: 0 }] }, 0],
    [{ items: [unknown, oil] }, 310],
    [{ items: [unknown], laborCost: 180 }, 180],
  ] as const;
  for (const [change, total] of costs) {
    expect((await ana.add(change)).body).toMatchObject({ total });
  }
});

test('nobody sees or adds visits in the car of someone else', async () => {
  const ana = await signIn('ana@example.com');
  const bia = await signIn('bia@example.com');
  const { body } = await ana.add();

  expect((await bia.list()).body).toEqual([]);
  const refused = [
    await bia.list(ana.carId),
    await bia.add({}, ana.carId),
    await bia.open(body.id, ana.carId),
    // Her own car doesn't open the visit of another one.
    await bia.open(body.id),
  ];
  // The same as for a car or a visit that doesn't exist.
  const missing = await bia.list(NO_SUCH_ID);
  expect(missing.status).toBe(HttpStatus.NOT_FOUND);
  expect(refused).toEqual(refused.map(() => missing));
  expect(await bia.open('not-an-id')).toEqual(missing);
  expect(await bia.list('not-an-id')).toEqual(missing);
  expect(await prisma.serviceVisit.count()).toBe(1);
});

test('stores the instant, and shows the clock of where the visit was', async () => {
  const ana = await signIn('ana@example.com');
  const lateAtNight = { date: '2026-12-30', time: '23:30' };

  const { body } = await ana.add(lateAtNight);

  expect(body).toMatchObject(lateAtNight);
  // As a number, because reading it back as a date hides a mistake.
  expect(
    await prisma.$queryRaw`SELECT extract(epoch FROM "occurredAt")::float8 AS seconds FROM "ServiceVisit"`,
  ).toEqual([{ seconds: Date.parse('2026-12-31T02:30:00Z') / 1000 }]);
});

test('lists the newest day first, and orders a day by the odometer', async () => {
  const ana = await signIn('ana@example.com');
  const typed = [
    ['2026-12-22', undefined, 88_110],
    ['2026-12-22', '08:00', 88_104],
    // Typed wrong, so that only the date can put it last.
    ['2025-03-10', undefined, 99_000],
    ['2026-12-22', '18:00', 88_120],
  ] as const;
  for (const [date, time, value] of typed) {
    await ana.add({ date, time, odometer: { value, unit: 'kilometer' } });
  }

  expect((await ana.list()).body).toMatchObject(
    [88_120, 88_110, 88_104, 99_000].map((value) => ({ odometer: { value } })),
  );
});

test('answers in the unit of the car', async () => {
  const ana = await signIn('ana@example.com', { distanceUnit: 'mile' });

  for (const value of [0, 1, 50_001, 9_999_999]) {
    const odometer = { value, unit: 'mile' };
    expect((await ana.add({ odometer })).body).toMatchObject({ odometer });
  }
  expect(
    (await ana.add({ odometer: { value: 80_467, unit: 'kilometer' } })).body,
  ).toMatchObject({ odometer: { value: 50_000, unit: 'mile' } });
});

test('the car shows its highest reading, whatever the order of the visits', async () => {
  const ana = await signIn('ana@example.com');
  const steps = [
    ['2026-03-10', 88_104, 88_104],
    // Found later, in an old invoice.
    ['2025-03-10', 62_834, 88_104],
    ['2026-06-10', 88_104, 88_104],
    ['2026-12-22', 90_000, 90_000],
  ] as const;

  for (const [date, value, shown] of steps) {
    const { status } = await ana.add({
      date,
      odometer: { value, unit: 'kilometer' },
    });
    expect(status).toBe(HttpStatus.CREATED);
    const odometer = { value: shown, unit: 'kilometer' };
    expect((await ana.openCar()).body).toMatchObject({ odometer });
    expect((await ana.listCars()).body).toMatchObject([{ odometer }]);
  }
});

test('an old visit leaves the odometer typed on the car', async () => {
  const ana = await signIn('ana@example.com');

  await ana.add({
    date: '2020-03-10',
    odometer: { value: 41_000, unit: 'kilometer' },
  });

  expect((await ana.openCar()).body).toMatchObject({ odometer: fox.odometer });
});

test('a visit only updates the odometer of its own car', async () => {
  const ana = await signIn('ana@example.com');
  const { body: other } = await ana.addCar({ model: 'Gol' });

  await ana.add({}, other.id);

  expect((await ana.listCars()).body).toMatchObject([
    { model: 'Fox', odometer: fox.odometer },
    { model: 'Gol', odometer: visit.odometer },
  ]);
});

test('a visit in another unit updates the odometer in the unit of the car', async () => {
  const ana = await signIn('ana@example.com', {
    distanceUnit: 'mile',
    odometer: { value: 50_000, unit: 'mile' },
  });
  const steps = [
    // Higher as a number, and lower as a distance.
    [{ value: 80_000, unit: 'kilometer' }, 50_000],
    [{ value: 88_104, unit: 'kilometer' }, 54_745],
  ] as const;

  for (const [odometer, value] of steps) {
    await ana.add({ odometer });
    expect((await ana.openCar()).body).toMatchObject({
      odometer: { value, unit: 'mile' },
    });
  }
});

test('a created service stays for the next visit, once', async () => {
  const ana = await signIn('ana@example.com');
  const bia = await signIn('bia@example.com');
  const mirror = { group: 'other', name: 'Retrovisor' };

  await ana.add({
    items: [
      { service: mirror, positions: ['left'] },
      { service: bumper, positions: [] },
      { service: { ...mirror, name: 'RETROVISOR' }, positions: ['right'] },
    ],
  });

  // Both sides of the mirror have the name as it was first typed.
  expect((await ana.list()).body).toMatchObject([
    {
      items: [
        { service: mirror, positions: ['left'] },
        { service: bumper, positions: [] },
        { service: mirror, positions: ['right'] },
      ],
    },
  ]);
  const { status, body } = await ana.listCreated();
  expect(status).toBe(HttpStatus.OK);
  expect(body).toHaveLength(2);
  expect(body).toEqual(
    expect.arrayContaining([
      { ...mirror, split: 'side' },
      { ...bumper, split: null },
    ]),
  );
  expect((await bia.listCreated()).body).toEqual([]);
});

test('remembers how a part splits until the person says something else', async () => {
  const ana = await signIn('ana@example.com');
  const steps = [
    [['front'], 'axle'],
    [[], 'axle'],
    [['front_left'], 'corner'],
  ] as const;

  for (const [positions, split] of steps) {
    await ana.add({ items: [{ service: bumper, positions }] });
    expect((await ana.listCreated()).body).toEqual([{ ...bumper, split }]);
  }
});

test('two visits at the same time create the same service once', async () => {
  const ana = await signIn('ana@example.com');
  const names = ['Um', 'Dois', 'Tres'].map((name) => ({
    service: { group: 'other', name },
    positions: [],
  }));

  const answers = await Promise.all(
    [names, names.toReversed(), names].map((items) => ana.add({ items })),
  );

  expect(answers.map(({ status }) => status)).toEqual(
    answers.map(() => HttpStatus.CREATED),
  );
  expect((await ana.listCreated()).body).toHaveLength(3);
});

test('when saving fails, no part of the visit stays', async () => {
  const ana = await signIn('ana@example.com');
  await prisma.$executeRaw`ALTER TABLE "ServiceItem" ADD CONSTRAINT broken CHECK (cost <> 13)`;

  const { status } = await ana.add({
    items: [
      { service: bumper, positions: [] },
      { ...oil, cost: 13 },
    ],
  });

  expect(status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
  expect((await ana.list()).body).toEqual([]);
  expect((await ana.listCreated()).body).toEqual([]);
});

test('says which field is wrong, and saves nothing', async () => {
  const ana = await signIn('ana@example.com');

  const { status, body } = await ana.add({
    timeZone: 'America/Atlantis',
    items: [{ service: bumper, positions: ['front'] }, oil, oil],
  });

  expect(status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
  expect(body.errors).toMatchObject([
    { field: 'timeZone', code: 'wrong_time_zone' },
    { field: 'items.2.positions', code: 'repeated_service' },
  ]);
  expect((await ana.list()).body).toEqual([]);
  expect((await ana.listCreated()).body).toEqual([]);
});

test('the database takes every ready-made service, and one per item', async () => {
  const ana = await signIn('ana@example.com');
  const items = services.map((service) => ({ service, positions: [] }));

  const { status, body } = await ana.add({ items });

  expect(status).toBe(HttpStatus.CREATED);
  expect(body).toMatchObject({ items });
  const both = { createdGroup: 'other', createdName: 'Rack' } as const;
  await expect(prisma.serviceItem.updateMany({ data: both })).rejects.toThrow(
    'one_service_check',
  );
  await expect(
    prisma.serviceItem.updateMany({ data: { service: null } }),
  ).rejects.toThrow('one_service_check');
});

test('deleting an account deletes its visits and created services', async () => {
  const ana = await signIn('ana@example.com');
  await ana.add({ items: [{ service: bumper, positions: [] }] });

  await prisma.user.delete({ where: { id: ana.accountId } });

  expect(await prisma.serviceVisit.count()).toBe(0);
  expect(await prisma.serviceItem.count()).toBe(0);
  expect(await prisma.createdService.count()).toBe(0);
});

test('every route needs a session', async () => {
  const url = await app.getUrl();

  for (const [method, path] of [
    ['GET', `/cars/${NO_SUCH_ID}/service-visits`],
    ['POST', `/cars/${NO_SUCH_ID}/service-visits`],
    ['GET', `/cars/${NO_SUCH_ID}/service-visits/${NO_SUCH_ID}`],
    ['GET', '/created-services'],
  ] as const) {
    expect((await fetch(url + path, { method })).status).toBe(
      HttpStatus.UNAUTHORIZED,
    );
  }
});
