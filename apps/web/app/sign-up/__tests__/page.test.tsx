import type { Locale } from '@retrovia/shared';
import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { getQueryClient } from '@/lib/api/query-client';
import { HttpStatus } from '@/lib/api/http-status';
import { renderWithIntl } from '@/test/render-with-intl';
import SignUpPage from '../page';

const request = vi.fn<typeof fetch>();

beforeEach(() => {
  request.mockReset();
  vi.stubGlobal('fetch', request);
});
afterEach(() => vi.unstubAllGlobals());

function accept() {
  request.mockResolvedValue(new Response(null, { status: 202 }));
}

function refuse(...errors: { field: string; code: string }[]) {
  request.mockResolvedValue(
    Response.json({ errors }, { status: HttpStatus.UNPROCESSABLE_ENTITY }),
  );
}

const email = () => screen.getByLabelText<HTMLInputElement>('Email');
const password = () => screen.getByLabelText<HTMLInputElement>('Password');

async function signUp(address: string, secret: string) {
  await renderWithIntl(<SignUpPage />);
  if (address) await userEvent.type(email(), address);
  if (secret) await userEvent.type(password(), secret);
  await userEvent.click(screen.getByRole('button', { name: 'Sign up' }));
}

test('sends the account and says which inbox to open', async () => {
  accept();
  await signUp('ana@example.com', 'green fox in the garage');

  const title = await screen.findByRole('heading', {
    name: 'Check your email',
  });
  expect(document.activeElement).toBe(title);
  expect(document.body.textContent).toContain(
    'We sent an email to' + 'ana@example.com',
  );
  expect(request).toHaveBeenCalledOnce();
  expect(request.mock.calls[0]).toMatchObject([
    '/api/accounts',
    {
      method: 'POST',
      body: JSON.stringify({
        email: 'ana@example.com',
        password: 'green fox in the garage',
      }),
    },
  ]);
});

test('forgets the password once it is sent', async () => {
  accept();
  await signUp('ana@example.com', 'green fox in the garage');
  await screen.findByRole('heading', { name: 'Check your email' });

  await vi.waitFor(() =>
    expect(getQueryClient().getMutationCache().getAll()).toEqual([]),
  );
});

test('sends what was typed before the page was ready', async () => {
  accept();
  await renderWithIntl(<SignUpPage />);
  email().value = 'ana@example.com';
  password().value = 'green fox in the garage';
  await userEvent.click(screen.getByRole('button', { name: 'Sign up' }));

  await screen.findByRole('heading', { name: 'Check your email' });
  expect(request.mock.calls[0]?.[1]?.body).toBe(
    JSON.stringify({
      email: 'ana@example.com',
      password: 'green fox in the garage',
    }),
  );
});

test('goes back to fix the email, without the password', async () => {
  accept();
  await signUp('ana@exmaple.com', 'green fox in the garage');
  await userEvent.click(
    await screen.findByRole('button', { name: 'Change the email' }),
  );

  expect(document.activeElement).toBe(email());
  expect(email().value).toBe('ana@exmaple.com');
  expect(password().value).toBe('');
});

test('sends once while the answer is on its way', async () => {
  const answer = Promise.withResolvers<Response>();
  request.mockReturnValue(answer.promise);
  await signUp('ana@example.com', 'green fox in the garage');

  const button = screen.getByRole('button', { name: 'Signing up' });
  expect(password().matches(':disabled')).toBe(true);
  await userEvent.click(button);

  expect(request).toHaveBeenCalledOnce();
  answer.resolve(new Response(null, { status: 202 }));
  await screen.findByRole('heading', { name: 'Check your email' });
});

test('two submits in the same instant send one request', async () => {
  accept();
  await renderWithIntl(<SignUpPage />);
  const form = email().form as HTMLFormElement;
  act(() => {
    fireEvent.submit(form);
    fireEvent.submit(form);
  });

  await screen.findByRole('heading', { name: 'Check your email' });
  expect(request).toHaveBeenCalledOnce();
});

test.each([
  ['', 'isEmail', 'Enter your email.'],
  ['ana@', 'isEmail', 'This email is incomplete.'],
  ['ana@example.com', 'somethingNew', 'Check this field.'],
])('explains why the email "%s" was refused', async (address, code, text) => {
  refuse({ field: 'email', code });
  await signUp(address, 'green fox in the garage');

  expect(await screen.findByText(text)).toBeDefined();
  expect(document.activeElement).toBe(email());
});

test.each([
  ['', 'minLength', 'Choose a password.'],
  ['taillight', 'minLength', 'It has 9 of the 12 characters.'],
  ['cafe\u0301', 'minLength', 'It has 4 of the 12 characters.'],
  ['\u2764\ufe0f'.repeat(6), 'minLength', 'It has 6 of the 12 characters.'],
  ['a'.repeat(129), 'maxLength', 'It has 129 characters. The limit is 128.'],
  [
    'Password@123',
    'isNotCommonPassword',
    "It's one of the most used. Choose another.",
  ],
])('explains why the password "%s" was refused', async (secret, code, text) => {
  refuse({ field: 'password', code });
  await signUp('ana@example.com', secret);

  expect(await screen.findByText(text)).toBeDefined();
  expect(document.activeElement).toBe(password());
});

test('an error leaves when its field changes, and the other one stays', async () => {
  refuse(
    { field: 'email', code: 'isEmail' },
    { field: 'password', code: 'minLength' },
  );
  await signUp('ana@', 'short');
  await screen.findByText('This email is incomplete.');

  await userEvent.type(email(), 'example.com');

  expect(screen.queryByText('This email is incomplete.')).toBeNull();
  expect(screen.getByText('It has 5 of the 12 characters.')).toBeDefined();
  expect(document.activeElement).toBe(email());
});

test.each([
  [HttpStatus.FORBIDDEN, 'Sign-up is closed for now.'],
  [
    HttpStatus.INTERNAL_SERVER_ERROR,
    'Something broke on our side. Try again in a few minutes.',
  ],
])(
  'says what happened on a %i and keeps what was typed',
  async (status, text) => {
    request.mockResolvedValue(new Response(null, { status }));
    await signUp('ana@example.com', 'green fox in the garage');

    await vi.waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(text),
    );
    expect(password().value).toBe('green fox in the garage');
  },
);

test('keeps the focus on the button when Enter sends and no field is wrong', async () => {
  request.mockResolvedValue(
    new Response(null, { status: HttpStatus.INTERNAL_SERVER_ERROR }),
  );
  await renderWithIntl(<SignUpPage />);
  await userEvent.type(email(), 'ana@example.com{Enter}');
  await vi.waitFor(() =>
    expect(screen.getByRole('alert').textContent).not.toBe(''),
  );

  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Sign up' }),
  );
});

test.each<[Locale, string, string]>([
  ['en', 'Sign up', 'Sign in'],
  ['pt-BR', 'Criar conta', 'Entrar'],
])('puts both ways on the signs in %s', async (locale, title, exit) => {
  await renderWithIntl(<SignUpPage />, locale);

  expect(screen.getByRole('heading', { name: title })).toBeDefined();
  expect(screen.getByRole('link', { name: exit }).getAttribute('href')).toBe(
    '/sign-in',
  );
});
