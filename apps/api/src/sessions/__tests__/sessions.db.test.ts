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
  await createAccount(email, true);
});

afterEach(async () => {
  vi.useRealTimers();
  await app.close();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function createAccount(address: string, emailVerified: boolean) {
  const { id } = await prisma.user.create({
    data: { email: address, emailVerified },
  });
  await prisma.account.create({
    data: {
      userId: id,
      accountId: id,
      providerId: 'credential',
      password: await hashPassword(password),
    },
  });
  return id;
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

  expect(setCookie).toMatch(/^__Secure-retrovia.session_token=/);
  expect(setCookie).toContain('; HttpOnly');
  expect(setCookie).toContain('; Secure');
  expect(setCookie).toContain('; SameSite=Lax');
  expect(setCookie).toContain('; Path=/');
  expect(setCookie).not.toContain('Domain');
});

test('reading the database is not enough to get into a session', async () => {
  const { cookie } = await signIn();
  const [session] = await prisma.session.findMany();

  const [name] = cookie.split('=');

  expect((await send('GET', { cookie })).status).toBe(HttpStatus.OK);
  expect(
    (await send('GET', { cookie: `${name}=${session?.token}` })).status,
  ).toBe(HttpStatus.UNAUTHORIZED);
});

test('signing in always starts another session, so a planted one is useless', async () => {
  const planted = await signIn();
  const { cookie } = await signIn(undefined, { cookie: planted.cookie });

  expect(cookie).not.toBe(planted.cookie);
});

test('keeps neither the address nor the browser of the person', async () => {
  await signIn(undefined, {
    headers: { 'X-Forwarded-For': '203.0.113.7', 'User-Agent': 'Browser' },
  });

  expect(await prisma.session.findFirst()).toMatchObject({
    ipAddress: '',
    userAgent: '',
  });
});

test('a wrong password gets the same answer for every address', async () => {
  await createAccount('unconfirmed@example.com', false);
  vi.mocked(checkPassword).mockClear();
  vi.mocked(hashPassword).mockClear();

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
  expect(checkPassword).toHaveBeenCalledTimes(2);
  expect(hashPassword).toHaveBeenCalledTimes(1);
});

test('the right password does not open an unconfirmed account', async () => {
  const address = 'unconfirmed@example.com';
  const accountId = await createAccount(address, false);

  const { status, body, setCookie } = await signIn({
    email: address,
    password,
  });

  expect(status).toBe(HttpStatus.FORBIDDEN);
  expect(JSON.parse(body)).toMatchObject({
    linkToken: expect.stringMatching(/^[\w-]{43}$/) as string,
  });
  expect(body).not.toContain(accountId);
  expect(setCookie).toBe('');
  expect(await prisma.session.count()).toBe(0);
});

test('a password from before today’s rules still works', async () => {
  await prisma.account.updateMany({
    data: { password: await hashPassword('short') },
  });

  expect((await signIn({ email, password: 'short' })).status).toBe(
    HttpStatus.NO_CONTENT,
  );
});

test.each([
  { email: 'ana@', password },
  { email, password: '' },
  { email },
  { email, password, rememberMe: false },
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
  expect(setCookie).toContain(`; Max-Age=${(30 * DAY_MS) / 1000};`);

  vi.setSystemTime(start + 59 * DAY_MS + 1);
  expect((await send('GET', { cookie })).status).toBe(HttpStatus.UNAUTHORIZED);
});

test('a password longer than any account can have is only a wrong one', async () => {
  expect((await signIn({ email, password: 'a'.repeat(129) })).status).toBe(
    HttpStatus.UNAUTHORIZED,
  );
});

test('a failure of the database is not a wrong password', async () => {
  await prisma.$executeRaw`ALTER TABLE "Session" ADD CHECK (false) NOT VALID`;

  expect((await signIn()).status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
});

test('signing out fails out loud when the session could not be deleted', async () => {
  const { cookie } = await signIn();
  await prisma.$executeRaw`CREATE FUNCTION refuse() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE 'refused'; END $$`;
  await prisma.$executeRaw`CREATE TRIGGER refuse BEFORE DELETE ON "Session" EXECUTE FUNCTION refuse()`;

  expect((await send('DELETE', { cookie })).status).toBe(
    HttpStatus.INTERNAL_SERVER_ERROR,
  );
});

test('a session that ends while it is renewed answers like any other that ended', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const { cookie } = await signIn();
  vi.setSystemTime(Date.now() + 2 * DAY_MS);
  // The renewal finds nothing to change.
  await prisma.$executeRaw`CREATE FUNCTION vanish() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NULL; END $$`;
  await prisma.$executeRaw`CREATE TRIGGER vanish BEFORE UPDATE ON "Session" FOR EACH ROW EXECUTE FUNCTION vanish()`;

  expect((await send('GET', { cookie })).status).toBe(HttpStatus.UNAUTHORIZED);
});

test('refuses to start with HTTPS and the secret of the example', async () => {
  vi.stubEnv('BETTER_AUTH_SECRET', 'only-for-development');

  await expect(
    Test.createTestingModule({ imports: [AppModule] }).compile(),
  ).rejects.toThrow('openssl rand');
});
