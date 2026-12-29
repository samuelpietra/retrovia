import { setTimeout } from 'node:timers/promises';
import { HttpStatus, type INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createTestDatabase } from '../../__fixtures__/database/databases.js';
import { AppModule } from '../../app.module.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { hashPassword } from '../password/hash-password.js';

vi.mock('../password/hash-password.js', { spy: true });

const driver = {
  email: 'driver@example.com',
  password: 'green fox in the garage',
};
// Far longer than a lookup in the local database takes.
const GRACE_MS = 200;

let app: INestApplication;

beforeEach(async () => {
  vi.stubEnv('DATABASE_URL', await createTestDatabase());
  vi.stubEnv('SIGN_UP_OPEN', 'true');
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  app = module.createNestApplication({ logger: false });
  await app.listen(0);
});

afterEach(async () => {
  await app.close();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function signUp(body: object) {
  const response = await fetch(`${await app.getUrl()}/accounts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.text() };
}

async function getRefusedCodes(password: string) {
  const { status, body } = await signUp({ ...driver, password });
  expect(status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
  const { errors } = JSON.parse(body) as { errors: { code: string }[] };
  return errors.map(({ code }) => code);
}

function getAccounts() {
  return app.get(PrismaService).account.findMany();
}

test('stores the account with a hash in place of the password', async () => {
  expect(await signUp(driver)).toEqual({
    status: HttpStatus.ACCEPTED,
    body: '',
  });

  const [account, ...others] = await getAccounts();
  expect(others).toEqual([]);
  expect(account?.email).toBe(driver.email);
  expect(account?.passwordHash).toMatch(/^\$argon2id\$/);
  expect(JSON.stringify(account)).not.toContain(driver.password);
});

test('a repeated email gets the same answer and changes nothing', async () => {
  const firstAnswer = await signUp(driver);
  const accounts = await getAccounts();
  const repeatedAnswer = await signUp({
    email: 'Driver@Example.com',
    password: 'another long password',
  });

  expect(repeatedAnswer).toEqual(firstAnswer);
  expect(await getAccounts()).toEqual(accounts);
});

test('a repeated email waits for the slow hash too, so the time reveals nothing', async () => {
  await signUp(driver);
  const hash = Promise.withResolvers<string>();
  vi.mocked(hashPassword).mockClear().mockReturnValueOnce(hash.promise);
  const onAnswer = vi.fn();

  const answer = signUp(driver).then(onAnswer);
  await vi.waitFor(() => expect(hashPassword).toHaveBeenCalled());
  await setTimeout(GRACE_MS);
  expect(onAnswer).not.toHaveBeenCalled();

  hash.resolve('any hash');
  await answer;
  expect(onAnswer).toHaveBeenCalled();
});

test('logs a repeated sign-up with the id of the account, never the email', async () => {
  const logs = (['log', 'warn', 'error'] as const).map((level) =>
    vi.spyOn(Logger.prototype, level),
  );
  await signUp(driver);
  await signUp(driver);

  const [account] = await getAccounts();
  const lines = logs
    .flatMap(({ mock }) => mock.calls.flat() as unknown[])
    .join('\n');
  expect(lines).toContain(account?.id);
  expect(lines).not.toContain(driver.email);
});

test('two sign-ups at the same time create one account', async () => {
  const answers = await Promise.all([signUp(driver), signUp(driver)]);

  expect(answers.map(({ status }) => status)).toEqual([
    HttpStatus.ACCEPTED,
    HttpStatus.ACCEPTED,
  ]);
  expect(await getAccounts()).toHaveLength(1);
});

test.each([
  ['12 characters', 'taillight-12'],
  ['128 characters', 'a'.repeat(128)],
  ['128 accented letters typed as two characters', 'e\u0301'.repeat(128)],
  ['spaces and accents, without uppercase or digits', 'pé na estrada já'],
])('accepts a password with %s', async (_, password) => {
  expect((await signUp({ ...driver, password })).status).toBe(
    HttpStatus.ACCEPTED,
  );
});

test.each([
  ['11 characters', 'a'.repeat(11), 'minLength'],
  ['6 accented letters typed as two', 'e\u0301'.repeat(6), 'minLength'],
  ['129 characters', 'a'.repeat(129), 'maxLength'],
  ['one of the most used', 'Password@123', 'isNotCommonPassword'],
])('refuses a password with %s', async (_, password, code) => {
  expect(await getRefusedCodes(password)).toEqual([code]);
  expect(await getAccounts()).toEqual([]);
});

test.each([undefined, null, 123, ['green fox in the garage']])(
  'never calls %j one of the most used passwords',
  async (password) => {
    const { status, body } = await signUp({ ...driver, password });

    expect(status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    expect(body).toContain('isString');
    expect(body).not.toContain('isNotCommonPassword');
  },
);

test('the same email in another case or accent form is one account', async () => {
  await signUp({ ...driver, email: 'jos\u00e9@example.com' });
  await signUp({ ...driver, email: 'JOSE\u0301@Example.com' });

  expect(await getAccounts()).toHaveLength(1);
});

test.each([
  ['incomplete', 'driver@'],
  ['with half of an emoji', '\ud800x@example.com'],
])('refuses an email that is %s', async (_, email) => {
  const { status, body } = await signUp({ ...driver, email });

  expect(status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
  expect(body).toContain('isEmail');
});

test.each([undefined, 'false'])(
  'answers 403 and stores nothing when SIGN_UP_OPEN is %s',
  async (value) => {
    vi.stubEnv('SIGN_UP_OPEN', value);

    expect((await signUp(driver)).status).toBe(HttpStatus.FORBIDDEN);
    expect(await getAccounts()).toEqual([]);
  },
);
