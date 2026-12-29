import { HttpStatus, type INestApplication } from '@nestjs/common';
import type { OpenAPIObject } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { AppModule } from '../../app.module.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { setupDocs } from '../setup-docs.js';

type Operation = NonNullable<OpenAPIObject['paths'][string]['get']>;

let app: INestApplication;

beforeEach(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue({})
    .compile();

  app = module.createNestApplication({ logger: false });
  setupDocs(app);
  await app.listen(0);
});

afterEach(async () => {
  await app.close();
});

test('serves Swagger UI at /docs', async () => {
  const response = await fetch(`${await app.getUrl()}/docs`);

  expect(response.status).toBe(HttpStatus.OK);
  expect(await response.text()).toContain('swagger-ui');
});

async function getSpec() {
  const response = await fetch(`${await app.getUrl()}/docs-json`);
  return (await response.json()) as OpenAPIObject;
}

test('describes what /health does and each answer it gives', async () => {
  const spec = await getSpec();

  expect(spec.paths['/health']?.get).toMatchObject({
    summary: expect.any(String) as string,
    responses: {
      [HttpStatus.OK]: jsonAnswer({ status: 'ok', database: 'up' }),
      [HttpStatus.SERVICE_UNAVAILABLE]: jsonAnswer({
        status: 'error',
        database: 'down',
      }),
    },
  });
  expect(spec.components?.schemas?.HealthResponse).toMatchObject({
    properties: {
      status: { enum: ['ok', 'error'] },
      database: { enum: ['up', 'down'] },
    },
    required: ['status', 'database'],
  });
});

function jsonAnswer(example: object) {
  return {
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/HealthResponse' },
        example,
      },
    },
  };
}

test('has no route or answer without a description', async () => {
  const { paths } = await getSpec();
  const operations = Object.values(paths).flatMap(
    (path) => Object.values(path) as Operation[],
  );

  expect(operations).not.toHaveLength(0);
  for (const { summary, responses } of operations) {
    expect(summary).toBeTruthy();
    for (const answer of Object.values(responses)) {
      expect(answer).toHaveProperty('description', expect.stringMatching(/./));
    }
  }
});

test('gives each operation its own short name', async () => {
  const { paths } = await getSpec();
  const names = Object.values(paths).flatMap((path) =>
    Object.values(path).map(
      (operation) => (operation as Operation).operationId,
    ),
  );

  expect(names).toContain('checkHealth');
  expect(new Set(names).size).toBe(names.length);
});

test('describes the answer to invalid data', async () => {
  const { components } = await getSpec();

  expect(components?.schemas).toMatchObject({
    ValidationErrorResponse: {
      required: ['statusCode', 'error', 'message', 'errors'],
    },
    FieldError: { required: ['field', 'code', 'message'] },
  });
});

test('matches the openapi.json that the web client is generated from', async () => {
  const spec = JSON.stringify(await getSpec(), null, 2) + '\n';

  await expect(
    spec,
    'openapi.json is out of date. Run: npm run client:generate',
  ).toMatchFileSnapshot('../../../openapi.json');
});
