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
import { BETTER_AUTH, type BetterAuth } from '../../auth/better-auth.js';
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

function confirm(link: { token: string }) {
  return post('/accounts/confirmation', link);
}

function askForNewLink({ token }: { token: string }) {
  return post('/accounts/confirmation-link', { token });
}

function getAccount() {
  return app.get(PrismaService).user.findUniqueOrThrow({ where: { email } });
}

async function getPasswordHash() {
  const { password } = await app
    .get(PrismaService)
    .account.findFirstOrThrow({ where: { user: { email } } });
  return password;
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
  expect([...url.searchParams.keys()]).toEqual(['token']);
  return { token: url.searchParams.get('token') ?? '' };
}

async function getNewestLink(count: number) {
  const [newest] = await waitForEmails(count);
  if (!newest) throw new Error('The inbox is empty');
  return readLink(newest);
}

test('an account is inactive until the link in the email is opened', async () => {
  await signUp();
  expect((await getAccount()).emailVerified).toBe(false);

  const link = await getNewestLink(1);
  expect(await confirm(link)).toEqual({
    status: HttpStatus.OK,
    body: JSON.stringify({ signedIn: false }),
  });
  expect((await getAccount()).emailVerified).toBe(true);
});

/** What a browser does with the cookies of an answer. */
function openBrowser() {
  const cookies = new Map<string, string>();
  return async (path: string, body?: object, method?: string) => {
    const response = await fetch(`${await app.getUrl()}${path}`, {
      method: method ?? (body ? 'POST' : 'GET'),
      headers: {
        'Content-Type': 'application/json',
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
    cookies: ['__Secure-retrovia.session_token'],
  });
  expect((await browser('/session')).body).toBe(JSON.stringify({ email }));
  // Loading the page again.
  expect((await browser('/accounts/confirmation', link)).body).toBe(signedIn);
});

test('opening the link again after signing out does not sign in', async () => {
  const browser = openBrowser();
  await browser('/accounts', { email, password });
  const link = await getNewestLink(1);
  await browser('/accounts/confirmation', link);
  await browser('/session', undefined, 'DELETE');

  expect((await browser('/accounts/confirmation', link)).body).toBe(signedOut);
  expect((await browser('/session')).status).toBe(HttpStatus.UNAUTHORIZED);
});

test('the cookie of the sign-up is useless after the account is active', async () => {
  const computer = openBrowser();
  const phone = openBrowser();
  await computer('/accounts', { email, password });
  const link = await getNewestLink(1);
  await phone('/accounts/confirmation', link);
  await computer('/session', { email, password });
  await computer('/session', undefined, 'DELETE');

  expect((await computer('/accounts/confirmation', link)).body).toBe(signedOut);
  expect((await computer('/session')).status).toBe(HttpStatus.UNAUTHORIZED);
});

test('another browser is not signed in by the link, even if it opens it first', async () => {
  const signUpBrowser = openBrowser();
  const otherBrowser = openBrowser();
  await signUpBrowser('/accounts', { email, password });
  await otherBrowser('/accounts', {
    email: `${randomUUID()}@example.com`,
    password,
  });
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

test('the cookie of the sign-up stops working after 7 days', async () => {
  const browser = openBrowser();
  await browser('/accounts', { email, password });
  const first = await getNewestLink(1);
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.now() + 7 * 24 * HOUR_MS);
  await askForNewLink(first);

  const link = await getNewestLink(2);
  expect((await browser('/accounts/confirmation', link)).body).toBe(signedOut);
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
  expect(first).toMatch(
    /^__Secure-retrovia.sign_up=[\w-]{43};.*HttpOnly; Secure/,
  );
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

test('the database never has the token of the link or the proof of the sign-up', async () => {
  const cookie = await fetchSignUpCookie();
  const { token } = await getNewestLink(1);
  const proof = /=([\w-]{43});/.exec(cookie)?.[1];

  const stored = JSON.stringify(
    await app.get(PrismaService).verification.findMany(),
  );
  expect(stored).toContain('sign-up:');
  expect(stored).not.toContain(token);
  expect(stored).not.toContain(proof);
});

test('the proof of the sign-up is gone after the account is active', async () => {
  await signUp();
  await confirm(await getNewestLink(1));

  const left = await app.get(PrismaService).verification.findMany();
  expect(left.map(({ identifier }) => identifier.split(':')[0])).toEqual([
    'confirm-email',
  ]);
});

test('the browser that signed up enters with a new link too', async () => {
  const browser = openBrowser();
  await browser('/accounts', { email, password });
  const first = await getNewestLink(1);
  await askForNewLink(first);

  const link = await getNewestLink(2);
  expect((await browser('/accounts/confirmation', link)).body).toBe(signedIn);
});

test('opening the link again works like the first time', async () => {
  await signUp();
  const link = await getNewestLink(1);
  await confirm(link);
  const account = await getAccount();

  expect((await confirm(link)).status).toBe(HttpStatus.OK);
  expect(await getAccount()).toEqual(account);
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
  expect((await getAccount()).emailVerified).toBe(false);

  expect((await askForNewLink(expired)).status).toBe(HttpStatus.ACCEPTED);
  const link = await getNewestLink(2);
  expect((await confirm(link)).status).toBe(HttpStatus.OK);
});

test('a new link cancels the previous one', async () => {
  await signUp();
  const previous = await getNewestLink(1);
  await askForNewLink(previous);
  const newest = await getNewestLink(2);

  expect((await confirm(previous)).status).toBe(HttpStatus.GONE);
  expect((await confirm(newest)).status).toBe(HttpStatus.OK);
});

test('signing up again before confirming replaces the password and the link', async () => {
  await signUp();
  const previous = await getNewestLink(1);
  const { id } = await getAccount();
  const passwordHash = await getPasswordHash();
  await signUp('another-long-password');
  const newest = await getNewestLink(2);

  expect((await getAccount()).id).toBe(id);
  expect(await getPasswordHash()).not.toBe(passwordHash);
  expect((await confirm(previous)).status).toBe(HttpStatus.GONE);
  expect((await confirm(newest)).status).toBe(HttpStatus.OK);
});

test('signing up with a confirmed email changes nothing and says so by email', async () => {
  const firstAnswer = await signUp();
  await confirm(await getNewestLink(1));
  const account = await getAccount();
  const passwordHash = await getPasswordHash();

  expect(await signUp('another-long-password')).toEqual(firstAnswer);
  const [email] = await waitForEmails(2);
  expect(email?.Subject).toBe('You already have an account');
  expect(email?.Text).toContain('https://retrovia.example/sign-in');
  expect(await getAccount()).toEqual(account);
  expect(await getPasswordHash()).toBe(passwordHash);
});

test('asking for a link never tells if the account exists or is confirmed', async () => {
  await signUp();
  const link = await getNewestLink(1);
  const pending = await askForNewLink(link);
  await confirm(await getNewestLink(2));

  expect(await askForNewLink(link)).toEqual(pending);
  expect(await askForNewLink({ token: 'A'.repeat(43) })).toEqual(pending);

  await app.close();
  expect(await getEmails(email)).toHaveLength(2);
});

test('refuses a token that came from no link', async () => {
  const cookie = await fetchSignUpCookie();
  const proof = /=([\w-]{43});/.exec(cookie)?.[1] ?? '';
  await getNewestLink(1);

  for (const token of ['', 'A'.repeat(43), proof]) {
    expect((await confirm({ token })).status).toBe(HttpStatus.GONE);
  }
  expect((await getAccount()).emailVerified).toBe(false);
});

test('a link that was replaced can still ask for another', async () => {
  await signUp();
  const first = await getNewestLink(1);
  await askForNewLink(first);
  await getNewestLink(2);
  await askForNewLink(first);

  expect((await confirm(await getNewestLink(3))).status).toBe(HttpStatus.OK);
});

test('a link that was replaced can still ask for another after Better Auth looks for a code', async () => {
  await signUp();
  const first = await getNewestLink(1);
  await askForNewLink(first);
  await getNewestLink(2);
  const { internalAdapter } = await app.get<BetterAuth>(BETTER_AUTH).$context;
  await internalAdapter.findVerificationValue('any');
  await askForNewLink(first);

  expect((await confirm(await getNewestLink(3))).status).toBe(HttpStatus.OK);
});

test('signing in before confirming sends another link, in the language of the screen', async () => {
  await signUp();
  await getNewestLink(1);
  await post('/session', { email, password }, 'pt-BR');

  const [newest] = await waitForEmails(2);
  expect(newest?.Subject).toBe('Confirme seu e-mail');
  expect((await getAccount()).emailVerified).toBe(false);
  expect((await confirm(await getNewestLink(2))).status).toBe(HttpStatus.OK);
});

test('a wrong password before confirming sends nothing and keeps the link', async () => {
  await signUp();
  const link = await getNewestLink(1);
  await post('/session', { email, password: 'wrong' });

  expect((await confirm(link)).status).toBe(HttpStatus.OK);
  await waitForEmails(1);
});

test('signing up with an email and trying to sign in never tells if it had an account', async () => {
  await signUp();
  await confirm(await getNewestLink(1));
  const answers = [];
  for (const address of [email, `new-${email}`]) {
    const account = { email: address, password: 'purple-cow-on-the-highway' };
    await post('/accounts', account);
    await vi.waitFor(async () =>
      expect((await getEmails(address)).length).toBeGreaterThan(
        address === email ? 1 : 0,
      ),
    );
    answers.push(await post('/session', account));
  }

  expect(answers[0]?.status).toBe(HttpStatus.UNAUTHORIZED);
  expect(answers[1]).toEqual(answers[0]);
});

test('no answer has the id of the account', async () => {
  const answers = [await signUp()];
  const { id } = await getAccount();
  const link = await getNewestLink(1);
  answers.push(await post('/session', { email, password }));
  await getNewestLink(2);
  answers.push(await askForNewLink(link));
  const newest = await getNewestLink(3);
  answers.push(await confirm(link));
  answers.push(await confirm(newest));

  expect(answers.map(({ status }) => status)).toEqual([
    HttpStatus.ACCEPTED,
    HttpStatus.UNAUTHORIZED,
    HttpStatus.ACCEPTED,
    HttpStatus.GONE,
    HttpStatus.OK,
  ]);
  expect(JSON.stringify(answers)).not.toContain(id);
});

test('refuses the link of an account that was deleted', async () => {
  await signUp();
  const link = await getNewestLink(1);
  await app.get(PrismaService).user.delete({ where: { email } });

  expect((await confirm(link)).status).toBe(HttpStatus.GONE);
});

test('an account whose password was not stored gets no link until the next sign-up', async () => {
  await signUp();
  const link = await getNewestLink(1);
  await app.get(PrismaService).account.deleteMany();
  await askForNewLink(link);
  await signUp();
  await confirm(await getNewestLink(2));

  expect((await getAccount()).emailVerified).toBe(true);
  expect(await getPasswordHash()).toMatch(/^\$argon2id\$/);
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
  const first = await getNewestLink(1);
  const silentServer = await startSilentServer();
  await app.close();
  vi.stubEnv('SMTP_URL', silentServer.url);
  await startApp();

  for (const address of [`new-${email}`, email, confirmed]) {
    email = address;
    expect((await signUp()).status).toBe(HttpStatus.ACCEPTED);
  }
  expect((await askForNewLink(first)).status).toBe(HttpStatus.ACCEPTED);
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
  const passwordHash = await getPasswordHash();
  await app.get(PrismaService)
    .$executeRaw`ALTER TABLE "Verification" ADD CHECK (false) NOT VALID`;
  const onError = vi.spyOn(Logger.prototype, 'error');

  await signUp('another-long-password');
  await vi.waitFor(() => expect(onError).toHaveBeenCalled());
  expect(await getPasswordHash()).toBe(passwordHash);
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
