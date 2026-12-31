import { HttpStatus, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ODOMETER_MAX } from '@retrovia/shared/schemas/car';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createTestDatabase } from '../../__fixtures__/database/databases.js';
import { AppModule } from '../../app.module.js';
import { AuthService } from '../../auth/auth.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const fox = {
  make: 'Volkswagen',
  model: 'Fox',
  version: 'Connect 1.6 MSI',
  yearBuilt: 2017,
  modelYear: 2018,
  plate: 'RTV1A23',
  odometer: { value: 88_104, unit: 'kilometer' },
  fuel: 'flex',
  distanceUnit: 'kilometer',
  volumeUnit: 'liter',
  currency: 'BRL',
};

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

/** Gives what the browser of a person who is signed in can do. */
async function signIn(email: string) {
  const { id } = await prisma.user.create({
    data: { email, emailVerified: true },
  });
  const cookies = await app.get(AuthService).startSession(id);
  const Cookie = cookies.map((cookie) => cookie.split(';')[0]).join('; ');

  async function send(method: string, path: string, body?: object) {
    const response = await fetch((await app.getUrl()) + path, {
      method,
      headers: { 'Content-Type': 'application/json', Cookie },
      body: body && JSON.stringify(body),
    });
    return {
      status: response.status as HttpStatus,
      body: (await response.json()) as { id: string; errors: unknown },
    };
  }
  return {
    accountId: id,
    add: (car: object) => send('POST', '/cars', car),
    list: () => send('GET', '/cars'),
    open: (id: string) => send('GET', `/cars/${id}`),
  };
}

test('a new car shows up in the list, after the ones already there', async () => {
  const ana = await signIn('ana@example.com');
  expect(await ana.list()).toEqual({ status: HttpStatus.OK, body: [] });

  const first = await ana.add(fox);
  const second = await ana.add({ ...fox, model: 'Lindinho' });

  const id = expect.any(String) as string;
  expect(first).toEqual({ status: HttpStatus.CREATED, body: { ...fox, id } });
  expect((await ana.list()).body).toEqual([first.body, second.body]);
  expect(await ana.open(first.body.id)).toEqual({
    status: HttpStatus.OK,
    body: first.body,
  });
});

test('nobody sees the car of someone else', async () => {
  const ana = await signIn('ana@example.com');
  const bia = await signIn('bia@example.com');
  const { body } = await ana.add(fox);

  expect((await bia.list()).body).toEqual([]);
  const refused = await bia.open(body.id);
  expect(refused.status).toBe(HttpStatus.NOT_FOUND);
  // The same as for a car that doesn't exist.
  expect(refused).toEqual(
    await bia.open('019b0000-0000-7000-8000-000000000000'),
  );
  expect(refused).toEqual(await bia.open('not-an-id'));
});

test('two people can have the same plate', async () => {
  const ana = await signIn('ana@example.com');
  const bia = await signIn('bia@example.com');
  await ana.add(fox);

  expect((await bia.add(fox)).status).toBe(HttpStatus.CREATED);
});

test.each(['kilometer', 'mile'])(
  'a car in %ss shows its odometer as typed',
  async (unit) => {
    const ana = await signIn('ana@example.com');

    for (const value of [0, 1, 50_000, 88_104, ODOMETER_MAX]) {
      const car = { ...fox, distanceUnit: unit, odometer: { value, unit } };
      const { body } = await ana.add(car);
      expect((await ana.open(body.id)).body).toMatchObject({
        odometer: { value, unit },
        distanceUnit: unit,
      });
    }
  },
);

test.each([
  [50, 'kilometer', '50.000'],
  [50_000, 'mile', '80467.200'],
])('stores %i %ss as %s kilometers', async (value, unit, stored) => {
  const ana = await signIn('ana@example.com');
  await ana.add({ ...fox, odometer: { value, unit } });

  const { odometerKm } = await prisma.car.findFirstOrThrow();
  expect(odometerKm.toFixed(3)).toBe(stored);
});

test('answers in the unit of the car, also for a reading in the other one', async () => {
  const ana = await signIn('ana@example.com');
  const { body } = await ana.add({
    ...fox,
    distanceUnit: 'kilometer',
    odometer: { value: 50_000, unit: 'mile' },
  });

  expect(body).toMatchObject({
    odometer: { value: 80_467, unit: 'kilometer' },
  });
});

test('a car can have no version and no plate', async () => {
  const ana = await signIn('ana@example.com');
  const { version, plate, ...car } = fox;
  expect([version, plate]).not.toContain(undefined);

  for (const body of [car, { ...car, version: ' ', plate: '' }]) {
    expect((await ana.add(body)).body).toMatchObject({
      version: null,
      plate: null,
    });
  }
});

test('says which field is wrong', async () => {
  const ana = await signIn('ana@example.com');

  const { status, body } = await ana.add({
    ...fox,
    make: '',
    modelYear: 2020,
    plate: '--',
  });

  expect(status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
  expect(body.errors).toMatchObject([
    { field: 'make', code: 'too_small' },
    { field: 'plate', code: 'invalid_format' },
    { field: 'modelYear', code: 'wrong_year' },
  ]);
  expect(
    (await ana.add({ ...fox, modelYear: 2020 })).body.errors,
  ).toMatchObject([{ field: 'modelYear', code: 'wrong_year' }]);
  expect(await prisma.car.count()).toBe(0);
});

test('nobody can add a car to someone else', async () => {
  const ana = await signIn('ana@example.com');
  const bia = await signIn('bia@example.com');

  expect((await ana.add({ ...fox, ownerId: bia.accountId })).status).toBe(
    HttpStatus.UNPROCESSABLE_ENTITY,
  );
});

test('every route needs a session', async () => {
  const url = await app.getUrl();

  for (const [method, path] of [
    ['GET', '/cars'],
    ['POST', '/cars'],
    ['GET', '/cars/019b0000-0000-7000-8000-000000000000'],
  ] as const) {
    expect((await fetch(url + path, { method })).status).toBe(
      HttpStatus.UNAUTHORIZED,
    );
  }
});

test('deleting an account deletes its cars', async () => {
  const ana = await signIn('ana@example.com');
  await ana.add(fox);

  await prisma.user.delete({ where: { id: ana.accountId } });

  expect(await prisma.car.count()).toBe(0);
});
