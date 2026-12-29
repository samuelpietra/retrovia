import { HttpStatus, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { HealthModule } from '../health.module.js';

const queryDatabase = vi.fn();
let app: INestApplication;

beforeEach(async () => {
  const module = await Test.createTestingModule({ imports: [HealthModule] })
    .overrideProvider(PrismaService)
    .useValue({ $queryRaw: queryDatabase })
    .compile();

  app = module.createNestApplication({ logger: false });
  await app.listen(0);
});

afterEach(async () => {
  await app.close();
});

async function getHealth() {
  const response = await fetch(`${await app.getUrl()}/health`);
  return { status: response.status, body: (await response.json()) as unknown };
}

test('answers 200 when the database is up', async () => {
  queryDatabase.mockResolvedValue([]);

  expect(await getHealth()).toEqual({
    status: HttpStatus.OK,
    body: { status: 'ok', database: 'up' },
  });
});

test('answers 503 when the database is down', async () => {
  queryDatabase.mockRejectedValue(new Error('connection refused'));

  expect(await getHealth()).toEqual({
    status: HttpStatus.SERVICE_UNAVAILABLE,
    body: { status: 'error', database: 'down' },
  });
});
