import { HttpStatus, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createTestDatabase } from '../../__fixtures__/database/databases.js';
import { AppModule } from '../../app.module.js';
import { EmailService } from '../../email/email.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { setupClientAddress } from '../setup-client-address.js';

const HOUR_S = 60 * 60;
const password = 'green-fox-in-the-garage';
const sendEmail = vi.fn(() => Promise.resolve());

let app: INestApplication;

beforeEach(async () => {
  sendEmail.mockClear();
  vi.stubEnv('DATABASE_URL', await createTestDatabase());
  vi.stubEnv('SIGN_UP_OPEN', 'true');
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(EmailService)
    .useValue({ send: sendEmail })
    .compile();
  app = module.createNestApplication({ logger: false });
  setupClientAddress(app);
  await app.listen(0);
});

afterEach(async () => {
  await app.close();
  vi.unstubAllEnvs();
});

async function post(path: string, body: object, address: string) {
  const response = await fetch(`${await app.getUrl()}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': address },
    body: JSON.stringify(body),
  });
  return {
    status: response.status,
    wait: Number(response.headers.get('Retry-After')),
  };
}

test.each([
  {
    name: 'sign-up',
    path: '/accounts',
    limit: 10,
    answer: HttpStatus.ACCEPTED,
    body: (count: number) => ({ email: `ana-${count}@example.com`, password }),
  },
  {
    name: 'request for a new link',
    path: '/accounts/confirmation-link',
    limit: 10,
    answer: HttpStatus.ACCEPTED,
    body: () => ({ token: 'any' }),
  },
  {
    name: 'request for a new password',
    path: '/accounts/password-link',
    limit: 10,
    answer: HttpStatus.ACCEPTED,
    body: (count: number) => ({ email: `ana-${count}@example.com` }),
  },
  {
    name: 'sign-in with another email',
    path: '/session',
    limit: 30,
    answer: HttpStatus.UNAUTHORIZED,
    body: (count: number) => ({ email: `ana-${count}@example.com`, password }),
  },
])(
  'one $name above $limit in an hour is refused, but only for that address',
  async ({ path, limit, answer, body }) => {
    for (let count = 1; count <= limit; count++) {
      // What the person writes in the list comes first, and changes nothing.
      const address = `198.51.100.${count}, 203.0.113.7`;
      expect((await post(path, body(count), address)).status).toBe(answer);
    }

    const { status, wait } = await post(path, body(0), '203.0.113.7');
    expect(status).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(wait).toBeGreaterThan(HOUR_S - 60);
    expect(wait).toBeLessThanOrEqual(HOUR_S);
    expect((await post(path, body(0), '203.0.113.8')).status).toBe(answer);
  },
);

test('a refused address uses up no tries of an email', async () => {
  const signIn = (email: string, address: string) =>
    post('/session', { email, password }, address);
  for (let count = 1; count <= 30; count++) {
    await signIn(`other-${count}@example.com`, '203.0.113.7');
  }
  for (let count = 1; count <= 5; count++) {
    await signIn('ana@example.com', '203.0.113.7');
  }

  const { status } = await signIn('ana@example.com', '203.0.113.8');
  expect(status).toBe(HttpStatus.UNAUTHORIZED);
});

test('a refused sign-up creates no account and sends no email', async () => {
  const address = '203.0.113.7';
  for (let count = 1; count <= 11; count++) {
    await post(
      '/accounts',
      { email: `ana-${count}@example.com`, password },
      address,
    );
  }

  // The emails are sent after the answer.
  await app.close();
  expect(await app.get(PrismaService).user.count()).toBe(10);
  expect(sendEmail).toHaveBeenCalledTimes(10);
});
