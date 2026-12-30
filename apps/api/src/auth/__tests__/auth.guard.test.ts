import {
  Controller,
  Get,
  HttpStatus,
  type INestApplication,
  Post,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { AppModule } from '../../app.module.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Public } from '../public.decorator.js';

@Controller('garage')
class GarageController {
  @Get()
  list() {
    return 'private';
  }

  @Post()
  create() {
    return 'private';
  }

  @Get(':id')
  find() {
    return 'private';
  }

  @Public()
  @Get(':id/history')
  history() {
    return 'public';
  }
}

@Public()
@Controller('landing')
class LandingController {
  @Get()
  read() {
    return 'public';
  }
}

interface ExpressRouter {
  stack: { route?: { path: string; stack: { method: string }[] } }[];
}

let app: INestApplication;

beforeEach(async () => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
    controllers: [GarageController, LandingController],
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

function getRoutes() {
  const { router } = app.getHttpAdapter().getInstance() as {
    router: ExpressRouter;
  };

  return router.stack.flatMap(({ route }) =>
    route
      ? route.stack.map(({ method }) => ({
          method: method.toUpperCase(),
          path: route.path,
        }))
      : [],
  );
}

async function getOpenRoutes() {
  const baseUrl = await app.getUrl();
  const openRoutes: string[] = [];
  for (const { method, path } of getRoutes()) {
    const { status }: { status: HttpStatus } = await fetch(baseUrl + path, {
      method,
    });
    if (status !== HttpStatus.UNAUTHORIZED) {
      openRoutes.push(`${method} ${path}`);
    }
  }
  return openRoutes;
}

test('answers 401 on a route that is not marked as public', async () => {
  const response = await fetch(`${await app.getUrl()}/garage`);

  expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
  expect(await response.json()).toEqual({
    statusCode: HttpStatus.UNAUTHORIZED,
    message: 'Unauthorized',
  });
});

test('opens only the routes marked as public', async () => {
  const sampleRoutes = ['GET /garage/:id/history', 'GET /landing'];
  const appRoutes = [
    'GET /health',
    'POST /accounts',
    'POST /accounts/confirmation',
    'POST /accounts/confirmation-link',
    'POST /accounts/password',
    'POST /accounts/password-link',
    'POST /session',
  ];

  expect((await getOpenRoutes()).sort()).toEqual(
    [...sampleRoutes, ...appRoutes].sort(),
  );
});
