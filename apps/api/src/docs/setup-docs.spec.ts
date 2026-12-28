import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { AppModule } from '../app.module.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { setupDocs } from './setup-docs.js';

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

  expect(response.status).toBe(200);
  expect(await response.text()).toContain('swagger-ui');
});

test('lists /health in the OpenAPI spec', async () => {
  const response = await fetch(`${await app.getUrl()}/docs-json`);

  expect(await response.json()).toMatchObject({
    paths: { '/health': { get: {} } },
  });
});
