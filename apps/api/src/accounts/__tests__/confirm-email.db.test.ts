import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { type AddressInfo, createServer, type Socket } from 'node:net';
import { HttpStatus, type INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { CONFIRMATION_LINK_HOURS } from '@retrovia/shared/schemas/confirm-email';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createTestDatabase } from '../../__fixtures__/database/databases.js';
import { getEmails } from '../../__fixtures__/inbox.js';
import { AppModule } from '../../app.module.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { hashPassword } from '../password/hash-password.js';

vi.mock('../password/hash-password.js', { spy: true });

const HOUR_MS = 60 * 60 * 1000;

let app: INestApplication;
let email: string;

beforeEach(async () => {
  // Every test shares the inbox, so each one has its own address.
  email = `driver-${randomUUID()}@example.com`;
  vi.stubEnv('DATABASE_URL', await createTestDatabase());
  vi.stubEnv('SIGN_UP_OPEN', 'true');
  await startApp();
});

afterEach(async () => {
  vi.useRealTimers();
  await app.close();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function startApp() {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  app = module.createNestApplication({ logger: false });
  await app.listen(0);
}

async function post(path: string, body: object, language?: string) {
  const response = await fetch(`${await app.getUrl()}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(language && { 'Accept-Language': language }),
    },
    body: JSON.stringify(body),
  });
  return { status: response.status as HttpStatus, body: await response.text() };
}

function signUp(password = 'green-fox-in-the-garage', language?: string) {
  return post('/accounts', { email, password }, language);
}

function confirm(link: { accountId: string; token: string }) {
  return post('/accounts/confirmation', link);
}

function askForNewLink(accountId: string) {
  return post('/accounts/confirmation-link', { accountId });
}

function getAccount() {
  return app.get(PrismaService).account.findUniqueOrThrow({ where: { email } });
}

async function waitForEmails(count: number) {
  return vi.waitFor(async () => {
    const emails = await getEmails(email);
    expect(emails).toHaveLength(count);
    return emails;
  });
}

function readLink({ Text }: { Text: string }) {
  const url = new URL(/https:\S+/.exec(Text)?.[0] ?? '');
  expect(url.origin + url.pathname).toBe(
    'https://retrovia.example/confirm-email',
  );
  return {
    accountId: url.searchParams.get('account') ?? '',
    token: url.searchParams.get('token') ?? '',
  };
}

async function getNewestLink(count: number) {
  const [newest] = await waitForEmails(count);
  if (!newest) throw new Error('The inbox is empty');
  return readLink(newest);
}

test('an account is inactive until the link in the email is opened', async () => {
  await signUp();
  expect((await getAccount()).emailConfirmedAt).toBeNull();

  const link = await getNewestLink(1);
  expect(await confirm(link)).toEqual({
    status: HttpStatus.OK,
    body: JSON.stringify({ signedIn: false }),
  });
  expect((await getAccount()).emailConfirmedAt).toBeInstanceOf(Date);
});

/** What a browser does with the cookies of an answer. */
function openBrowser() {
  const cookies = new Map<string, string>();
  return async (path: string, body?: object) => {
    const response = await fetch(`${await app.getUrl()}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-Proto': 'https',
        Cookie: [...cookies].map((cookie) => cookie.join('=')).join('; '),
      },
      body: body && JSON.stringify(body),
    });
    for (const cookie of response.headers.getSetCookie()) {
      const [, name = '', value = ''] = /^([^=]+)=([^;]*)/.exec(cookie) ?? [];
      if (value) cookies.set(name, value);
      else cookies.delete(name);
    }
    return {
      status: response.status as HttpStatus,
      body: await response.text(),
      cookies: [...cookies.keys()],
    };
  };
}

const signedIn = JSON.stringify({ signedIn: true });
const signedOut = JSON.stringify({ signedIn: false });
const password = 'green-fox-in-the-garage';

test('the browser that signed up is signed in by the link', async () => {
  const browser = openBrowser();
  await browser('/accounts', { email, password });
  const link = await getNewestLink(1);

  expect(await browser('/accounts/confirmation', link)).toEqual({
    status: HttpStatus.OK,
    body: signedIn,
    cookies: ['__Host-session'],
  });
  expect((await browser('/session')).body).toBe(JSON.stringify({ email }));
  expect((await browser('/accounts/confirmation', link)).body).toBe(signedIn);
});

test('another browser is not signed in by the link, even if it opens it first', async () => {
  const signUpBrowser = openBrowser();
  const otherBrowser = openBrowser();
  await signUpBrowser('/accounts', { email, password });
  await otherBrowser('/accounts', { email: `other-${email}`, password });
  const link = await getNewestLink(1);

  expect((await otherBrowser('/accounts/confirmation', link)).body).toBe(
    signedOut,
  );
  expect((await otherBrowser('/session')).status).toBe(HttpStatus.UNAUTHORIZED);
  // The link was already used, so it opens nothing here either.
  expect((await signUpBrowser('/accounts/confirmation', link)).body).toBe(
    signedOut,
  );
});

test('a browser is not signed in to a password that someone else chose', async () => {
  const browser = openBrowser();
  await browser('/accounts', { email, password });
  await getNewestLink(1);
  await signUp('another-long-password');

  const link = await getNewestLink(2);
  expect((await browser('/accounts/confirmation', link)).body).toBe(signedOut);
});

test('the cookies of a sign-up never tell that the email has an account', async () => {
  const first = await fetchSignUpCookie();
  await confirm(await getNewestLink(1));
  const repeated = await fetchSignUpCookie();

  const hideValue = (cookie: string) =>
    cookie.replace(/=[\w-]{43};/, '=…;').replace(/Expires=[^;]+/, '');
  expect(first).toMatch(/^__Host-sign-up=[\w-]{43};.*HttpOnly; Secure/);
  expect(hideValue(repeated)).toBe(hideValue(first));
  expect(repeated).not.toBe(first);
});

async function fetchSignUpCookie() {
  const response = await fetch(`${await app.getUrl()}/accounts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return response.headers.getSetCookie().join();
}

test('the database never has the token of the link', async () => {
  await signUp();
  const { token } = await getNewestLink(1);

  const stored = await app.get(PrismaService).emailConfirmation.findMany();
  expect(stored).toHaveLength(1);
  expect(JSON.stringify(stored)).not.toContain(token);
});

test('opening the link again works like the first time', async () => {
  await signUp();
  const link = await getNewestLink(1);
  await confirm(link);
  const { emailConfirmedAt } = await getAccount();

  expect((await confirm(link)).status).toBe(HttpStatus.OK);
  expect((await getAccount()).emailConfirmedAt).toEqual(emailConfirmedAt);
});

test('opening the link twice at the same moment works both times', async () => {
  await signUp();
  const link = await getNewestLink(1);

  const answers = await Promise.all([confirm(link), confirm(link)]);
  expect(answers.map(({ status }) => status)).toEqual([
    HttpStatus.OK,
    HttpStatus.OK,
  ]);
});

test('an expired link activates nothing, and a new one does', async () => {
  await signUp();
  const expired = await getNewestLink(1);
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.now() + CONFIRMATION_LINK_HOURS * HOUR_MS);

  expect((await confirm(expired)).status).toBe(HttpStatus.GONE);
  expect((await getAccount()).emailConfirmedAt).toBeNull();

  expect((await askForNewLink(expired.accountId)).status).toBe(
    HttpStatus.ACCEPTED,
  );
  const link = await getNewestLink(2);
  expect((await confirm(link)).status).toBe(HttpStatus.OK);
});

test('a new link cancels the previous one', async () => {
  await signUp();
  const previous = await getNewestLink(1);
  await askForNewLink(previous.accountId);
  const newest = await getNewestLink(2);

  expect((await confirm(previous)).status).toBe(HttpStatus.GONE);
  expect((await confirm(newest)).status).toBe(HttpStatus.OK);
});

test('signing up again before confirming replaces the password and the link', async () => {
  await signUp();
  const previous = await getNewestLink(1);
  const { id, passwordHash } = await getAccount();
  await signUp('another-long-password');
  const newest = await getNewestLink(2);

  const account = await getAccount();
  expect(account.id).toBe(id);
  expect(account.passwordHash).not.toBe(passwordHash);
  expect((await confirm(previous)).status).toBe(HttpStatus.GONE);
  expect((await confirm(newest)).status).toBe(HttpStatus.OK);
});

test('signing up with a confirmed email changes nothing and says so by email', async () => {
  const firstAnswer = await signUp();
  await confirm(await getNewestLink(1));
  const account = await getAccount();

  expect(await signUp('another-long-password')).toEqual(firstAnswer);
  const [email] = await waitForEmails(2);
  expect(email?.Subject).toBe('You already have an account');
  expect(email?.Text).toContain('https://retrovia.example/sign-in');
  expect(await getAccount()).toEqual(account);
});

test('asking for a link never tells if the account exists or is confirmed', async () => {
  await signUp();
  const link = await getNewestLink(1);
  const pending = await askForNewLink(link.accountId);
  await confirm(await getNewestLink(2));

  expect(await askForNewLink(link.accountId)).toEqual(pending);
  expect(await askForNewLink(randomUUID())).toEqual(pending);

  await app.close();
  expect(await getEmails(email)).toHaveLength(2);
});

test.each([
  ['another token', { token: 'A'.repeat(43) }],
  ['an account that does not exist', { accountId: randomUUID() }],
])('refuses a link with %s', async (_, change) => {
  await signUp();
  const link = await getNewestLink(1);

  expect((await confirm({ ...link, ...change })).status).toBe(HttpStatus.GONE);
  expect((await getAccount()).emailConfirmedAt).toBeNull();
});

test('refuses the link of one account for another', async () => {
  await signUp();
  const { token } = await getNewestLink(1);
  const other = await app
    .get(PrismaService)
    .account.create({ data: { email: 'other@example.com', passwordHash: '' } });

  expect((await confirm({ accountId: other.id, token })).status).toBe(
    HttpStatus.GONE,
  );
});

test.each([
  ['en', 'Confirm your email', `${CONFIRMATION_LINK_HOURS} hours`],
  ['pt-BR', 'Confirme seu e-mail', `${CONFIRMATION_LINK_HOURS} horas`],
  ['pt', 'Confirme seu e-mail', `${CONFIRMATION_LINK_HOURS} horas`],
  ['ja', 'Confirm your email', `${CONFIRMATION_LINK_HOURS} hours`],
])('writes to a person who reads %s', async (language, subject, deadline) => {
  await signUp(undefined, language);

  const [message] = await waitForEmails(1);
  expect(message?.Subject).toBe(subject);
  expect(message?.Text).toContain(deadline);
  expect(message?.HTML).toContain(deadline);
});

/** Takes the connection and never says a word. */
async function startSilentServer() {
  const sockets: Socket[] = [];
  const server = createServer((socket) => sockets.push(socket)).listen(0);
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  return {
    url: `smtp://localhost:${port}`,
    close: () => {
      sockets.forEach((socket) => socket.destroy());
      server.close();
    },
  };
}

test('no answer waits for the email, so the time reveals nothing', async () => {
  await signUp();
  await confirm(await getNewestLink(1));
  const confirmed = email;
  email = `pending-${email}`;
  await signUp();
  const { accountId } = await getNewestLink(1);
  const silentServer = await startSilentServer();
  await app.close();
  vi.stubEnv('SMTP_URL', silentServer.url);
  await startApp();

  for (const address of [`new-${email}`, email, confirmed]) {
    email = address;
    expect((await signUp()).status).toBe(HttpStatus.ACCEPTED);
  }
  expect((await askForNewLink(accountId)).status).toBe(HttpStatus.ACCEPTED);
  silentServer.close();
});

test('stopping the API in the middle of a sign-up still sends the email', async () => {
  vi.mocked(hashPassword).mockClear();
  const answer = signUp();
  await vi.waitFor(() => expect(hashPassword).toHaveBeenCalled());
  await app.close();

  expect((await answer).status).toBe(HttpStatus.ACCEPTED);
  expect(await getEmails(email)).toHaveLength(1);
});

test('keeps the password when the new link could not be stored', async () => {
  await signUp();
  await getNewestLink(1);
  const { passwordHash } = await getAccount();
  await app.get(PrismaService)
    .$executeRaw`ALTER TABLE "EmailConfirmation" ADD CHECK (false) NOT VALID`;
  const onError = vi.spyOn(Logger.prototype, 'error');

  await signUp('another-long-password');
  await vi.waitFor(() => expect(onError).toHaveBeenCalled());
  expect((await getAccount()).passwordHash).toBe(passwordHash);
});

test.each([undefined, 'retrovia.example', 'localhost:3000'])(
  'refuses to start when the address of the web app is %s',
  async (address) => {
    vi.stubEnv('WEB_URL', address);

    await expect(
      Test.createTestingModule({ imports: [AppModule] }).compile(),
    ).rejects.toThrow();
  },
);

test('stopping the API waits for the emails that are on their way', async () => {
  await signUp();
  await app.close();

  expect(await getEmails(email)).toHaveLength(1);
});

test('logs an email that failed with the id of the account, never the address', async () => {
  await app.close();
  vi.stubEnv('SMTP_URL', 'smtp://localhost:1');
  const onError = vi.spyOn(Logger.prototype, 'error');
  await startApp();
  await signUp();
  const { id } = await getAccount();
  await app.close();

  const lines = onError.mock.calls.flat().map(String).join('\n');
  expect(lines).toContain(id);
  expect(lines).toContain('ESOCKET');
  expect(lines).not.toContain(email);
});
