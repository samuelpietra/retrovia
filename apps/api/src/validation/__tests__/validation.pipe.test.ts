import {
  Body,
  Controller,
  HttpStatus,
  type INestApplication,
  Post,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, expect, test } from 'vitest';
import * as zod from 'zod/mini';
import { AppModule } from '../../app.module.js';
import { Public } from '../../auth/public.decorator.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const sampleSchema = zod.strictObject({
  odometer: zod.int(),
  shop: zod.strictObject({ city: zod.string() }),
});

@Public()
@Controller('sample')
class SampleController {
  @Post()
  create(@Body({ schema: sampleSchema }) body: zod.infer<typeof sampleSchema>) {
    return body;
  }

  @Post('unchecked')
  createUnchecked(@Body() body: unknown) {
    return body;
  }
}

let app: INestApplication;

beforeEach(async () => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
    controllers: [SampleController],
  })
    .overrideProvider(PrismaService)
    .useValue({})
    .compile();

  app = module.createNestApplication({ logger: false });
  await app.listen(0);
});

afterEach(async () => {
  await app.close();
});

function postSample(body: unknown) {
  return postJson(JSON.stringify(body));
}

async function postJson(body: string, path = '/sample') {
  const response = await fetch(`${await app.getUrl()}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });
  return { status: response.status, body: (await response.json()) as unknown };
}

test('accepts valid data', async () => {
  const sample = { odometer: 42000, shop: { city: 'Curitiba' } };

  expect(await postSample(sample)).toEqual({
    status: HttpStatus.CREATED,
    body: sample,
  });
});

test('answers 422 with the field and its error code when a type is wrong', async () => {
  const sample = { odometer: 'a lot', shop: { city: 'Curitiba' } };

  expect(await postSample(sample)).toEqual({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    body: {
      statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      error: 'Unprocessable Entity',
      message: 'Validation failed',
      errors: [
        {
          field: 'odometer',
          code: 'invalid_type',
          message: 'Invalid input: expected number, received string',
        },
      ],
    },
  });
});

test('answers 400 without fields when the JSON is malformed', async () => {
  const { status, body } = await postJson('{"odometer":');

  expect(status).toBe(HttpStatus.BAD_REQUEST);
  expect(body).not.toHaveProperty('errors');
});

test('points to a nested field by its full path', async () => {
  const sample = { odometer: 42000, shop: { city: 7 } };

  expect(await postSample(sample)).toMatchObject({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    body: { errors: [{ field: 'shop.city', code: 'invalid_type' }] },
  });
});

test('refuses every field the endpoint does not know', async () => {
  const sample = {
    odometer: 42000,
    shop: { city: 'Curitiba', isOpen: true },
    isAdmin: true,
  };

  expect(await postSample(sample)).toMatchObject({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    body: {
      errors: [
        { field: 'shop.isOpen', code: 'unrecognized_keys' },
        { field: 'isAdmin', code: 'unrecognized_keys' },
      ],
    },
  });
});

test('a body full of unknown fields gets a short answer', async () => {
  const keys = Array.from({ length: 5000 }, (_, i) => [`key${i}`, 0]);
  const request = JSON.stringify(Object.fromEntries(keys));

  const { status, body } = await postJson(request);

  expect(status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
  expect(JSON.stringify(body).length).toBeLessThan(request.length * 20);
});

test('never runs an endpoint that forgot to say what it accepts', async () => {
  const { status } = await postJson('{"isAdmin":true}', '/sample/unchecked');

  expect(status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
});
