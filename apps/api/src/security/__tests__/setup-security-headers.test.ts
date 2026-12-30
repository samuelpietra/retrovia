import {
  Controller,
  Get,
  HttpStatus,
  type INestApplication,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { AppModule } from '../../app.module.js';
import { Public } from '../../auth/public.decorator.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { setupSecurityHeaders } from '../setup-security-headers.js';

@Controller('garage')
class GarageController {
  @Get()
  list() {
    return 'private';
  }

  @Public()
  @Get('history')
  history() {
    return 'public';
  }
}

let app: INestApplication;

beforeEach(async () => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
    controllers: [GarageController],
  })
    .overrideProvider(PrismaService)
    .useValue({})
    .compile();

  app = module.createNestApplication({ logger: false });
  setupSecurityHeaders(app);
  await app.listen(0);
});

afterEach(async () => {
  await app.close();
});

test.each([
  { path: '/garage/history', status: HttpStatus.OK },
  { path: '/garage', status: HttpStatus.UNAUTHORIZED },
  { path: '/nowhere', status: HttpStatus.NOT_FOUND },
])('protects the $status answer', async ({ path, status }) => {
  const response = await fetch((await app.getUrl()) + path);

  expect(response.status).toBe(status);
  expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  expect(response.headers.get('Content-Security-Policy')).toContain(
    "default-src 'self'",
  );
  expect(response.headers.has('X-Powered-By')).toBe(false);
});

test('does not send the browser to HTTPS where there is none', async () => {
  const response = await fetch(`${await app.getUrl()}/garage/history`);

  expect(response.headers.get('Content-Security-Policy')).not.toContain(
    'upgrade-insecure-requests',
  );
});
