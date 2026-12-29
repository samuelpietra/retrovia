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

test('a repeated email also pays for the slow hash, so the answer takes as long', async () => {
  await signUp(driver);
  await signUp(driver);

  expect(hashPassword).toHaveBeenCalledTimes(2);
});

test('logs a repeated sign-up with the id of the account, never the email', async () => {
  const log = vi.spyOn(Logger.prototype, 'log');
  await signUp(driver);
  await signUp(driver);

  const [account] = await getAccounts();
  const lines = log.mock.calls.flat().join('\n');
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
  ['spaces and accents, without uppercase or digits', 'pé na estrada já'],
])('accepts a password with %s', async (_, password) => {
  expect((await signUp({ ...driver, password })).status).toBe(
    HttpStatus.ACCEPTED,
  );
});

test.each([
  ['11 characters', 'a'.repeat(11), 'minLength'],
  ['129 characters', 'a'.repeat(129), 'maxLength'],
  ['one of the most used', 'Password@123', 'isNotCommonPassword'],
])('refuses a password with %s', async (_, password, code) => {
  expect(await getRefusedCodes(password)).toEqual([code]);
  expect(await getAccounts()).toEqual([]);
});

test('refuses an incomplete email', async () => {
  const { status, body } = await signUp({ ...driver, email: 'driver@' });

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
