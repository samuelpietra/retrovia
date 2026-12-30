import { HttpStatus, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createTestDatabase } from '../../__fixtures__/database/databases.js';
import {
  checkPassword,
  hashPassword,
} from '../../accounts/password/hash-password.js';
import { AppModule } from '../../app.module.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { setupCsrfProtection } from '../../security/setup-csrf-protection.js';

vi.mock('../../accounts/password/hash-password.js', { spy: true });

const DAY_MS = 24 * 60 * 60 * 1000;
const WEB_URL = 'https://retrovia.example';
const email = 'ana@example.com';
const password = 'green-fox-in-the-garage';

let app: INestApplication;
let prisma: PrismaService;

beforeEach(async () => {
  vi.stubEnv('DATABASE_URL', await createTestDatabase());
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  app = module.createNestApplication({ logger: false });
  setupCsrfProtection(app);
  await app.listen(0);
  prisma = app.get(PrismaService);
  await createAccount(email, new Date());
});

afterEach(async () => {
  vi.useRealTimers();
  await app.close();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function createAccount(address: string, emailConfirmedAt: Date | null) {
  return prisma.account.create({
    data: {
      email: address,
      passwordHash: await hashPassword(password),
      emailConfirmedAt,
    },
  });
}

interface Options {
  cookie?: string;
  body?: object;
  headers?: Record<string, string>;
}

async function send(
  method: string,
  { cookie, body, headers }: Options = {},
  path = '/session',
) {
  const response = await fetch((await app.getUrl()) + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Forwarded-Proto': 'https',
      ...(cookie && { Cookie: cookie }),
      ...headers,
    },
    body: body && JSON.stringify(body),
  });
  const setCookie = response.headers.get('Set-Cookie') ?? '';
  return {
    status: response.status as HttpStatus,
    body: await response.text(),
    headers: response.headers,
    setCookie,
    cookie: setCookie.split(';')[0] ?? '',
  };
}

function signIn(body: object = { email, password }, options: Options = {}) {
  return send('POST', { ...options, body });
}

test('a person signs in, stays signed in and signs out', async () => {
  expect((await send('GET')).status).toBe(HttpStatus.UNAUTHORIZED);

  const { status, cookie } = await signIn();
  expect(status).toBe(HttpStatus.NO_CONTENT);
  expect(await send('GET', { cookie })).toMatchObject({
    status: HttpStatus.OK,
    body: JSON.stringify({ email }),
  });

  expect((await send('DELETE', { cookie })).status).toBe(HttpStatus.NO_CONTENT);
  expect((await send('GET', { cookie })).status).toBe(HttpStatus.UNAUTHORIZED);
  expect(await prisma.session.count()).toBe(0);
});

test('signing out leaves the other browsers signed in', async () => {
  const phone = await signIn();
  const computer = await signIn();

  await send('DELETE', { cookie: phone.cookie });

  expect((await send('GET', { cookie: computer.cookie })).status).toBe(
    HttpStatus.OK,
  );
});

test('the cookie is out of reach of scripts, other sites and plain HTTP', async () => {
  const { setCookie } = await signIn();

  expect(setCookie).toMatch(/^__Host-session=/);
  expect(setCookie).toContain('; HttpOnly');
  expect(setCookie).toContain('; Secure');
  expect(setCookie).toContain('; SameSite=Lax');
  expect(setCookie).toContain('; Path=/');
  expect(setCookie).not.toContain('Domain');
});

test('the database cannot give anyone a session', async () => {
  const { cookie } = await signIn();
  const [session] = await prisma.session.findMany();

  const id = decodeURIComponent(cookie).split('=s:')[1]?.split('.')[0];
  expect(id).toHaveLength(32);
  expect(JSON.stringify(session)).not.toContain(id);
});

test('signing in always changes the session, so a planted one is useless', async () => {
  const first = await signIn();
  const second = await signIn(undefined, { cookie: first.cookie });

  expect(second.cookie).not.toBe(first.cookie);
  expect((await send('GET', { cookie: first.cookie })).status).toBe(
    HttpStatus.UNAUTHORIZED,
  );
});

test('a wrong password gets the same answer for every address', async () => {
  await createAccount('unconfirmed@example.com', null);
  vi.mocked(checkPassword).mockClear();

  const answers = [];
  for (const address of [
    email,
    'unconfirmed@example.com',
    'unknown@example.com',
  ]) {
    const { status, body } = await signIn({
      email: address,
      password: 'wrong',
    });
    answers.push({ status, body });
  }

  expect(answers[0]).toEqual({
    status: HttpStatus.UNAUTHORIZED,
    body: JSON.stringify({
      message: 'Wrong email or password',
      error: 'Unauthorized',
      statusCode: HttpStatus.UNAUTHORIZED,
    }),
  });
  expect(new Set(answers.map((answer) => JSON.stringify(answer))).size).toBe(1);
  // The slow part of the answer.
  expect(checkPassword).toHaveBeenCalledTimes(3);
});

test('the right password does not open an unconfirmed account', async () => {
  const address = 'unconfirmed@example.com';
  const { id } = await createAccount(address, null);

  const { status, body, setCookie } = await signIn({
    email: address,
    password,
  });

  expect(status).toBe(HttpStatus.FORBIDDEN);
  expect(JSON.parse(body)).toMatchObject({ accountId: id });
  expect(setCookie).toBe('');
  expect(await prisma.session.count()).toBe(0);
});

test('a password from before today’s rules still works', async () => {
  await prisma.account.update({
    where: { email },
    data: { passwordHash: await hashPassword('short') },
  });

  expect((await signIn({ email, password: 'short' })).status).toBe(
    HttpStatus.NO_CONTENT,
  );
});

test.each([
  { email: 'ana@', password },
  { email, password: '' },
  { email },
  {},
])('refuses %j', async (body) => {
  expect((await signIn(body)).status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
});

test('the 6th try in a minute is refused, for a known or an unknown email', async () => {
  for (const address of [email, 'unknown@example.com']) {
    for (let count = 1; count <= 5; count++) {
      expect((await signIn({ email: address, password: 'wrong' })).status).toBe(
        HttpStatus.UNAUTHORIZED,
      );
    }
    // Writing it another way doesn't start the count again.
    const { status, headers } = await signIn({
      email: address.toUpperCase(),
      password,
    });
    expect(status).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(Number(headers.get('Retry-After'))).toBeGreaterThan(0);
  }

  expect((await signIn({ email: 'other@example.com', password })).status).toBe(
    HttpStatus.UNAUTHORIZED,
  );
});

test('another site cannot use the session to change data', async () => {
  const { cookie } = await signIn();
  const fromOtherSite = {
    Origin: 'https://other.example',
    'Sec-Fetch-Site': 'cross-site',
  };

  expect(
    (await send('DELETE', { cookie, headers: fromOtherSite })).status,
  ).toBe(HttpStatus.FORBIDDEN);
  expect(
    // An address without HTTPS, such as a phone in development, only sends `Origin`.
    (await send('DELETE', { cookie, headers: { Origin: WEB_URL } })).status,
  ).toBe(HttpStatus.NO_CONTENT);
});

test('each day of use gives 30 more days', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const { cookie } = await signIn();
  const start = Date.now();
  const getExpiry = async () =>
    (await prisma.session.findFirstOrThrow()).expiresAt.getTime() - start;

  vi.setSystemTime(start + DAY_MS / 2);
  await send('GET', { cookie });
  expect(await getExpiry()).toBe(30 * DAY_MS);

  vi.setSystemTime(start + 29 * DAY_MS);
  const { setCookie } = await send('GET', { cookie });
  expect(await getExpiry()).toBe(59 * DAY_MS);
  expect(setCookie).toContain(
    `Expires=${new Date(start + 59 * DAY_MS).toUTCString()}`,
  );

  vi.setSystemTime(start + 59 * DAY_MS);
  expect((await send('GET', { cookie })).status).toBe(HttpStatus.UNAUTHORIZED);
});

test('signing in clears the sessions of the account that expired', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  await signIn();
  vi.setSystemTime(Date.now() + 31 * DAY_MS);
  await signIn();

  expect(await prisma.session.count()).toBe(1);
});
