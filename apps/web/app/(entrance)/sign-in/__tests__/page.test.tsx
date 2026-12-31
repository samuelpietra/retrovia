import type { Locale } from '@retrovia/shared';
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, afterEach, expect, test, vi } from 'vitest';
import { HttpStatus } from '@/lib/api/http-status';
import { getQueryClient } from '@/lib/api/query-client';
import { renderWithIntl } from '@/test/render-with-intl';
import EntranceLayout from '../../layout';
import SignInPage from '../page';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const WRONG =
  'Wrong email or password. Just signed up? Confirm with the link in your email.';
const answers = vi.fn<(method: string) => unknown>();
const request = vi.fn((path: string, init?: RequestInit) =>
  Promise.resolve(answers(init?.method ?? 'GET') as Response),
);

let signedIn: boolean;
let oldSession: Promise<Response> | undefined;
let signInAnswer: () => Response | Promise<Response>;

beforeEach(() => {
  signedIn = false;
  oldSession = undefined;
  signInAnswer = () => new Response(null, { status: HttpStatus.NO_CONTENT });
  router.replace.mockReset();
  request.mockClear();
  getQueryClient().clear();
  answers.mockImplementation((method) => {
    if (method === 'POST') return signInAnswer();
    if (oldSession) return oldSession;
    return signedIn
      ? Response.json({ email: 'ana@example.com' })
      : new Response(null, { status: HttpStatus.UNAUTHORIZED });
  });
  vi.stubGlobal('fetch', request);
});
afterEach(() => vi.unstubAllGlobals());

const email = () => screen.getByLabelText<HTMLInputElement>('Email');
const password = () => screen.getByLabelText<HTMLInputElement>('Password');
const signInButton = () => screen.getByRole('button', { name: 'Sign in' });

function open(locale?: Locale) {
  return renderWithIntl(
    <EntranceLayout>
      <SignInPage />
    </EntranceLayout>,
    locale,
  );
}

function posts() {
  return request.mock.calls.filter(([, init]) => init?.method === 'POST');
}

async function signIn(secret = 'short') {
  await open();
  await userEvent.type(email(), 'ana@example.com');
  await userEvent.type(password(), secret);
  await userEvent.click(signInButton());
}

function refuse(status: number) {
  signInAnswer = () => Response.json(null, { status });
}

test('signs in, and forgets the data of whoever was here before', async () => {
  getQueryClient().setQueryData(['cars'], ['the car of someone else']);
  await signIn();

  await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith('/cars'));
  expect(getQueryClient().getQueryData(['cars'])).toBeUndefined();
  expect(getQueryClient().getMutationCache().getAll()).toEqual([]);
  expect(posts()).toMatchObject([
    [
      '/api/session',
      { body: JSON.stringify({ email: 'ana@example.com', password: 'short' }) },
    ],
  ]);
  // Nothing can be tapped until the next page is here.
  expect(
    screen
      .getByRole('button', { name: 'Signing in' })
      .getAttribute('aria-disabled'),
  ).toBe('true');
});

test('someone who is already signed in goes on', async () => {
  signedIn = true;
  await open();

  await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith('/cars'));
});

test('needs a valid email and any password', async () => {
  await open();
  expect(signInButton().matches(':disabled')).toBe(true);

  await userEvent.type(email(), 'ana@');
  await userEvent.type(password(), 'x');
  expect(screen.getByText('Invalid email')).toBeDefined();
  expect(signInButton().matches(':disabled')).toBe(true);

  await userEvent.type(email(), 'example.com');
  expect(signInButton().matches(':disabled')).toBe(false);
});

test('a wrong password says one thing, without pointing to a field', async () => {
  refuse(HttpStatus.UNAUTHORIZED);
  await signIn();

  expect(await screen.findByText(WRONG)).toBeDefined();
  expect(document.querySelector('[aria-invalid="true"]')).toBeNull();
  await vi.waitFor(() => expect(document.activeElement).toBe(password()));
  expect(email().value).toBe('ana@example.com');
  expect(router.replace).not.toHaveBeenCalled();

  await userEvent.type(password(), 'er');
  expect(screen.queryByText(WRONG)).toBeNull();
});

test.each([
  [HttpStatus.FORBIDDEN, "Your account can't do this."],
  [HttpStatus.TOO_MANY_REQUESTS, 'Too many tries. Try again later'],
  [
    HttpStatus.INTERNAL_SERVER_ERROR,
    'Something went wrong. Try again in a few minutes.',
  ],
])('explains a %i', async (status, text) => {
  refuse(status);
  await signIn();

  expect(await screen.findByText(text)).toBeDefined();
});

test('two submits in the same instant send one request', async () => {
  const response = Promise.withResolvers<Response>();
  signInAnswer = () => response.promise;
  await open();
  await userEvent.type(email(), 'ana@example.com');
  await userEvent.type(password(), 'short');
  const form = email().closest('form')!;
  await act(async () => {
    fireEvent.submit(form);
    fireEvent.submit(form);
    await Promise.resolve();
  });
  await vi.waitFor(() => expect(posts()).toHaveLength(1));

  response.resolve(new Response(null, { status: HttpStatus.UNAUTHORIZED }));
  await screen.findByText(WRONG);
  expect(posts()).toHaveLength(1);
});

test('someone who leaves before the answer keeps nothing of who was here before', async () => {
  const response = Promise.withResolvers<Response>();
  signInAnswer = () => response.promise;
  getQueryClient().setQueryData(['cars'], ['the car of someone else']);
  await signIn();
  cleanup();

  response.resolve(new Response(null, { status: HttpStatus.NO_CONTENT }));
  await vi.waitFor(() =>
    expect(getQueryClient().getQueryData(['cars'])).toBeUndefined(),
  );
});

test('a late answer about the old session waits for the new one', async () => {
  const session = Promise.withResolvers<Response>();
  const response = Promise.withResolvers<Response>();
  oldSession = session.promise;
  signInAnswer = () => response.promise;
  await signIn();
  await act(async () => {
    session.resolve(Response.json({ email: 'bia@example.com' }));
    await vi.waitFor(() =>
      expect(getQueryClient().getQueryCache().getAll()[0]?.state.status).toBe(
        'success',
      ),
    );
    // React Query tells the screen in the next turn.
    await new Promise((resolve) => setTimeout(resolve));
  });
  expect(router.replace).not.toHaveBeenCalled();

  response.resolve(new Response(null, { status: HttpStatus.NO_CONTENT }));
  await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith('/cars'));
});

test('speaks Portuguese', async () => {
  await open('pt-BR');

  expect(screen.getByRole('heading', { name: 'Entrar' })).toBeDefined();
  expect(screen.getByRole('link', { name: 'Criar conta' })).toBeDefined();
});
