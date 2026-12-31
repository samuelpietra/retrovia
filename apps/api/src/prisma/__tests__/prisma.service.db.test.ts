import {
  Body,
  Controller,
  HttpStatus,
  type INestApplication,
  Post,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import * as zod from 'zod/mini';
import { createTestDatabase } from '../../__fixtures__/database/databases.js';
import { AppModule } from '../../app.module.js';
import { Public } from '../../auth/public.decorator.js';
import { PrismaModule } from '../prisma.module.js';
import { PrismaService } from '../prisma.service.js';

const sampleSchema = zod.strictObject({ email: zod.email() });

@Public()
@Controller('sample')
class SampleController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  async create(
    @Body({ schema: sampleSchema }) { email }: zod.infer<typeof sampleSchema>,
  ) {
    await this.prisma.$executeRaw`INSERT INTO sample (email) VALUES (${email})`;
    return { email };
  }
}

const sample = { email: 'driver@example.com' };
let app: INestApplication;

beforeEach(async () => {
  vi.stubEnv('DATABASE_URL', await createTestDatabase());
  const module = await Test.createTestingModule({
    imports: [AppModule, PrismaModule],
    controllers: [SampleController],
  }).compile();

  app = module.createNestApplication({ logger: false });
  await app.listen(0);
});

afterEach(async () => {
  await app.close();
  vi.unstubAllEnvs();
});

async function postSample() {
  const response = await fetch(`${await app.getUrl()}/sample`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sample),
  });
  return response.status;
}

function getStoredSamples() {
  return app.get(PrismaService).$queryRaw`SELECT email FROM sample`;
}

test('stores in PostgreSQL what a request sends', async () => {
  expect(await postSample()).toBe(HttpStatus.CREATED);
  expect(await getStoredSamples()).toEqual([sample]);
});

test('keeps one row when two requests send the same unique value', async () => {
  const statuses = await Promise.all([postSample(), postSample()]);

  expect(statuses.sort()).toEqual([
    HttpStatus.CREATED,
    HttpStatus.INTERNAL_SERVER_ERROR,
  ]);
  expect(await getStoredSamples()).toEqual([sample]);
});

test('keeps the instant in a database that is not in UTC', async () => {
  const prisma = app.get(PrismaService);
  await prisma.$executeRaw`CREATE TABLE visit (at timestamptz NOT NULL)`;
  await prisma.$executeRawUnsafe(
    `DO $$ BEGIN EXECUTE format('ALTER DATABASE %I SET timezone TO %L', current_database(), 'America/Sao_Paulo'); END $$`,
  );
  // The zone of a database only reaches new connections.
  await prisma.$disconnect();
  const at = new Date('2026-12-31T17:30:00Z');

  await prisma.$executeRaw`INSERT INTO visit VALUES (${at})`;

  // As a number, because reading it back as a date hides the mistake.
  expect(
    await prisma.$queryRaw`SELECT at, extract(epoch FROM at)::float8 AS seconds FROM visit`,
  ).toEqual([{ at, seconds: at.getTime() / 1000 }]);
});
