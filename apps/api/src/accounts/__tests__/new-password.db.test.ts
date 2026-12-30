import { randomUUID } from 'node:crypto';
import { HttpStatus, type INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PASSWORD_LINK_MINUTES } from '@retrovia/shared/schemas/new-password';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createTestDatabase } from '../../__fixtures__/database/databases.js';
import { getEmails } from '../../__fixtures__/inbox.js';
import { AppModule } from '../../app.module.js';
import { EmailService } from '../../email/email.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const OLD = 'green-fox-in-the-garage';
const NEW = 'yellow-truck-by-the-lake';

let app: INestApplication;
let email: string;

beforeEach(async () => {
  // Every test shares the inbox, so each one has its own address.
  email = `driver-${randomUUID()}@example.com`;
  vi.stubEnv('DATABASE_URL', await createTestDatabase());
  vi.stubEnv('SIGN_UP_OPEN', 'true');
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  app = module.createNestApplication({ logger: false });
  await app.listen(0);
});

afterEach(async () => {
  vi.useRealTimers();
  await app.close();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function send(path: string, body?: object, cookie = '') {
  const response = await fetch(`${await app.getUrl()}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Forwarded-Proto': 'https',
      Cookie: cookie,
    },
    body: body && JSON.stringify(body),
  });
  return {
    status: response.status as HttpStatus,
    body: await response.text(),
    cookie: response.headers
      .getSetCookie()
      .map((text) => text.split(';')[0])
      .join('; '),
  };
}

const signUp = (password = OLD) => send('/accounts', { email, password });
const signIn = (password: string) => send('/session', { email, password });
const forget = (address = email) =>
  send('/accounts/password-link', { email: address });
const setPassword = (token: string, password = NEW) =>
  send('/accounts/password', { token, password });

/** Waits for the inbox to have this many emails, and reads the newest. */
async function readNewest(count: number) {
  const emails = await vi.waitFor(async () => {
    const found = await getEmails(email);
    expect(found).toHaveLength(count);
    return found;
  });
  const url = new URL(/https?:\S+/.exec(emails[0]?.Text ?? '')?.[0] ?? '');
  return {
    subject: emails[0]?.Subject,
    page: url.pathname,
    token: url.searchParams.get('token') ?? '',
  };
}

async function createActiveAccount() {
  await signUp();
  const { token } = await readNewest(1);
  await send('/accounts/confirmation', { token });
}

test('the link sets a new password once, and ends every session', async () => {
  await createActiveAccount();
  const { cookie } = await signIn(OLD);
  expect((await send('/session', undefined, cookie)).status).toBe(
    HttpStatus.OK,
  );

  expect(await forget()).toEqual({
    status: HttpStatus.ACCEPTED,
    body: '',
    cookie: '',
  });
  const { page, token } = await readNewest(2);
  expect(page).toBe('/new-password');
  // Nobody is signed in by this.
  expect(await setPassword(token)).toEqual({
    status: HttpStatus.NO_CONTENT,
    body: '',
    cookie: '',
  });

  expect((await send('/session', undefined, cookie)).status).toBe(
    HttpStatus.UNAUTHORIZED,
  );
  expect((await signIn(OLD)).status).toBe(HttpStatus.UNAUTHORIZED);
  expect((await signIn(NEW)).status).toBe(HttpStatus.NO_CONTENT);
  expect(await readNewest(3)).toEqual({
    subject: 'Your password was changed',
    page: '/forgot-password',
    token: '',
  });

  expect((await setPassword(token, 'another-long-password')).status).toBe(
    HttpStatus.GONE,
  );
  expect((await signIn(NEW)).status).toBe(HttpStatus.NO_CONTENT);
});

test('an expired link changes nothing', async () => {
  await createActiveAccount();
  await forget();
  const { token } = await readNewest(2);

  vi.useFakeTimers({
    toFake: ['Date'],
    now: Date.now() + PASSWORD_LINK_MINUTES * 60_000 + 1000,
  });
  expect((await setPassword(token)).status).toBe(HttpStatus.GONE);
  expect((await signIn(OLD)).status).toBe(HttpStatus.NO_CONTENT);
  await app.close();
  expect(await getEmails(email)).toHaveLength(2);
});

test('only the newest link works', async () => {
  await createActiveAccount();
  await forget();
  const first = await readNewest(2);
  await forget();
  const second = await readNewest(3);

  expect((await setPassword(first.token)).status).toBe(HttpStatus.GONE);
  expect((await setPassword(second.token)).status).toBe(HttpStatus.NO_CONTENT);
});

test('two requests with the same link set only one password', async () => {
  await createActiveAccount();
  await forget();
  const { token } = await readNewest(2);

  const answers = await Promise.all([
    setPassword(token),
    setPassword(token, 'another-long-password'),
  ]);
  expect(answers.map(({ status }) => status).sort()).toEqual([
    HttpStatus.NO_CONTENT,
    HttpStatus.GONE,
  ]);
});

test('the new password follows the rules of a sign-up, and the link still works after a refusal', async () => {
  await createActiveAccount();
  await forget();
  const { token } = await readNewest(2);

  for (const password of ['short', 'password1234', 'com espaço e acento']) {
    expect((await setPassword(token, password)).status).toBe(
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
  expect((await setPassword(token)).status).toBe(HttpStatus.NO_CONTENT);
});

test('an unknown email gets the same answer, without waiting for the account, and no email', async () => {
  await createActiveAccount();
  const sendEmail = vi.spyOn(app.get(EmailService), 'send');
  const error = vi.spyOn(Logger.prototype, 'error');
  const lookup = Promise.withResolvers<null>();
  vi.spyOn(app.get(PrismaService).user, 'findUnique').mockReturnValueOnce(
    lookup.promise as never,
  );

  const unknown = await forget('unknown@example.com');
  expect(await forget()).toEqual(unknown);
  lookup.resolve(null);

  await app.close();
  expect(sendEmail).toHaveBeenCalledOnce();
  expect(sendEmail.mock.calls[0]?.[0]).toBe(email);
  expect(error).not.toHaveBeenCalled();
});

test('an account that waits for its confirmation gets that link instead', async () => {
  await signUp();
  await readNewest(1);
  await forget();

  const { page, token } = await readNewest(2);
  expect(page).toBe('/confirm-email');
  expect((await setPassword(token)).status).toBe(HttpStatus.GONE);
  expect((await send('/accounts/confirmation', { token })).status).toBe(
    HttpStatus.OK,
  );
});

test('the owner of an email takes back an account confirmed with the password of someone else', async () => {
  const stranger = 'password-of-a-stranger';
  await signUp();
  await readNewest(1);
  await signUp(stranger);
  await send('/accounts/confirmation', await readNewest(2).then(getToken));
  const { cookie } = await signIn(stranger);
  expect((await signIn(OLD)).status).toBe(HttpStatus.UNAUTHORIZED);

  await forget();
  await setPassword((await readNewest(3)).token);

  expect((await signIn(NEW)).status).toBe(HttpStatus.NO_CONTENT);
  expect((await signIn(stranger)).status).toBe(HttpStatus.UNAUTHORIZED);
  expect((await send('/session', undefined, cookie)).status).toBe(
    HttpStatus.UNAUTHORIZED,
  );
});

test('the database has no token of a link', async () => {
  await createActiveAccount();
  await forget();
  const { token } = await readNewest(2);

  const stored = await app.get(PrismaService).verification.findMany();
  expect(stored.length).toBeGreaterThan(0);
  expect(JSON.stringify(stored)).not.toContain(token);
});

function getToken({ token }: { token: string }) {
  return { token };
}
