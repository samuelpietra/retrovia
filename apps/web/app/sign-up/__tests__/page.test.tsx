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
  await signUp('ana@example.com', 'green-fox-in-the-garage');

  const title = await screen.findByRole('heading', { name: 'Confirm email' });
  // The signs left behind are only there to be seen moving away.
  expect(screen.getAllByRole('heading')).toEqual([title]);
  expect(screen.queryByRole('link')).toBeNull();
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
        password: 'green-fox-in-the-garage',
      }),
    },
  ]);
});

test('forgets the password once it is sent', async () => {
  accept();
  await signUp('ana@example.com', 'green-fox-in-the-garage');
  await screen.findByRole('heading', { name: 'Confirm email' });

  await vi.waitFor(() =>
    expect(getQueryClient().getMutationCache().getAll()).toEqual([]),
  );
});

test('sends what was typed before the page was ready', async () => {
  accept();
  await renderWithIntl(<SignUpPage />);
  email().value = 'ana@example.com';
  password().value = 'green-fox-in-the-garage';
  await userEvent.click(screen.getByRole('button', { name: 'Sign up' }));

  await screen.findByRole('heading', { name: 'Confirm email' });
  expect(request.mock.calls[0]?.[1]?.body).toBe(
    JSON.stringify({
      email: 'ana@example.com',
      password: 'green-fox-in-the-garage',
    }),
  );
});

test('uses the suggested password, and shows it', async () => {
  accept();
  await signUp('ana@example.com', 'short');
  await userEvent.click(screen.getByRole('button', { name: 'Tip' }));
  const use = screen.getByRole('button', { name: 'Use this one' });
  await vi.waitFor(() => expect(use.matches(':disabled')).toBe(false));
  await userEvent.click(use);

  expect(screen.queryByRole('dialog')).toBeNull();
  expect(password().value).toMatch(/^([A-Z][a-z]+-){3}\d{2}$/);
  expect(password().type).toBe('text');
  expect(document.activeElement).toBe(password());
  await vi.waitFor(() =>
    expect(password().getAttribute('aria-invalid')).not.toBe('true'),
  );
});

test('hides the password while it is sent', async () => {
  request.mockReturnValue(new Promise(() => {}));
  await renderWithIntl(<SignUpPage />);
  await userEvent.click(screen.getByRole('button', { name: 'Show' }));
  await userEvent.type(email(), 'ana@example.com');
  await userEvent.type(password(), 'green-fox-in-the-garage{Enter}');

  await screen.findByRole('button', { name: 'Signing up' });
  expect(password().type).toBe('password');
});

test('goes back to fix the email, without the password', async () => {
  accept();
  await signUp('ana@exmaple.com', 'green-fox-in-the-garage');
  await userEvent.click(
    await screen.findByRole('button', { name: 'Change the email' }),
  );

  expect(screen.getByRole('heading').textContent).toBe('Sign up');
  expect(document.activeElement).toBe(email());
  expect(email().value).toBe('ana@exmaple.com');
  expect(password().value).toBe('');
});

test('sends once while the answer is on its way', async () => {
  const answer = Promise.withResolvers<Response>();
  request.mockReturnValue(answer.promise);
  await signUp('ana@example.com', 'green-fox-in-the-garage');

  const button = screen.getByRole('button', { name: 'Signing up' });
  expect(password().matches(':disabled')).toBe(true);
  await userEvent.click(button);

  expect(request).toHaveBeenCalledOnce();
  answer.resolve(new Response(null, { status: 202 }));
  await screen.findByRole('heading', { name: 'Confirm email' });
});

test('two submits in the same instant send one request', async () => {
  accept();
  await renderWithIntl(<SignUpPage />);
  await userEvent.type(email(), 'ana@example.com');
  await userEvent.type(password(), 'green-fox-in-the-garage');
  const form = email().form as HTMLFormElement;
  act(() => {
    fireEvent.submit(form);
    fireEvent.submit(form);
  });

  await screen.findByRole('heading', { name: 'Confirm email' });
  expect(request).toHaveBeenCalledOnce();
});

test.each([
  ['', 'Enter your email.'],
  ['ana@', 'Enter a valid email, like name@example.com.'],
  ['josé@example.com', 'Enter a valid email, like name@example.com.'],
])('does not send the email "%s"', async (address, text) => {
  await signUp(address, 'green-fox-in-the-garage');

  expect(await screen.findByText(text)).toBeDefined();
  expect(document.activeElement).toBe(email());
  expect(request).not.toHaveBeenCalled();
});

test.each([
  ['', 'Choose a password.'],
  ['taillight', 'It has 9 of the 12 characters.'],
  [
    'green fox in the garage',
    'Use letters without accents, numbers and symbols, with no spaces.',
  ],
  [
    'maçã-na-estrada',
    'Use letters without accents, numbers and symbols, with no spaces.',
  ],
  [
    '\u{1F697}'.repeat(12),
    'Use letters without accents, numbers and symbols, with no spaces.',
  ],
  ['a'.repeat(129), 'It has 129 characters. The limit is 128.'],
])('does not send the password "%s"', async (secret, text) => {
  await signUp('ana@example.com', secret);

  expect(await screen.findByText(text)).toBeDefined();
  expect(document.activeElement).toBe(password());
  expect(request).not.toHaveBeenCalled();
});

test('says what is wrong as soon as the person leaves the field', async () => {
  await renderWithIntl(<SignUpPage />);
  await userEvent.type(email(), 'ana@');
  expect(
    screen.queryByText('Enter a valid email, like name@example.com.'),
  ).toBeNull();

  await userEvent.tab();

  expect(
    await screen.findByText('Enter a valid email, like name@example.com.'),
  ).toBeDefined();
  expect(document.activeElement).toBe(password());
});

test('a refusal of the API that the form did not see coming', async () => {
  refuse({ field: 'email', code: 'isEmail' });
  await signUp(`${'a'.repeat(65)}@example.com`, 'green-fox-in-the-garage');

  expect(
    await screen.findByText('Enter a valid email, like name@example.com.'),
  ).toBeDefined();
});

test('says nothing about an empty field the person only passed through', async () => {
  await renderWithIntl(<SignUpPage />);
  await userEvent.click(email());
  await userEvent.tab();
  await userEvent.click(email());

  expect(email().getAttribute('aria-invalid')).not.toBe('true');
  expect(password().getAttribute('aria-invalid')).not.toBe('true');
});

test('waits while the person is still on the password, showing it', async () => {
  await renderWithIntl(<SignUpPage />);
  await userEvent.type(password(), 'short');
  await userEvent.click(screen.getByRole('button', { name: 'Show' }));
  expect(password().getAttribute('aria-invalid')).not.toBe('true');

  await userEvent.click(email());

  expect(
    await screen.findByText('It has 5 of the 12 characters.'),
  ).toBeDefined();
});

test('follows the correction, and leaves the other field alone', async () => {
  await signUp('ana@', 'short');
  await screen.findByText('Enter a valid email, like name@example.com.');

  await userEvent.type(password(), 'er');
  expect(
    await screen.findByText('It has 7 of the 12 characters.'),
  ).toBeDefined();
  expect(
    screen.getByText('Enter a valid email, like name@example.com.'),
  ).toBeDefined();

  await userEvent.type(password(), '-road-home');
  await vi.waitFor(() =>
    expect(password().getAttribute('aria-invalid')).not.toBe('true'),
  );
});

test.each([
  ['email', 'somethingNew', 'Check this field.', email],
  [
    'password',
    'isNotCommonPassword',
    "It's one of the most used. Choose another.",
    password,
  ],
])(
  'shows what only the API can refuse in the %s',
  async (field, code, text, input) => {
    refuse({ field, code });
    await signUp('ana@example.com', 'Password@123');

    expect(await screen.findByText(text)).toBeDefined();
    expect(document.activeElement).toBe(input());

    // Leaving the field without a change fixes nothing.
    await userEvent.click(screen.getByRole('heading'));
    await userEvent.tab();
    expect(screen.getByText(text)).toBeDefined();

    await userEvent.type(input(), 'x');
    await vi.waitFor(() => expect(screen.queryByText(text)).toBeNull());
  },
);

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
    await signUp('ana@example.com', 'green-fox-in-the-garage');

    await vi.waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(text),
    );
    expect(password().value).toBe('green-fox-in-the-garage');
  },
);

test('an old failure leaves when a field is wrong', async () => {
  request.mockResolvedValue(
    new Response(null, { status: HttpStatus.INTERNAL_SERVER_ERROR }),
  );
  await signUp('ana@example.com', 'green-fox-in-the-garage');
  await vi.waitFor(() =>
    expect(screen.getByRole('alert').textContent).not.toBe(''),
  );

  await userEvent.clear(email());
  await userEvent.click(screen.getByRole('button', { name: 'Sign up' }));

  expect(await screen.findByText('Enter your email.')).toBeDefined();
  expect(screen.getByRole('alert').textContent).toBe('');
});

test('keeps the focus on the button when Enter sends and no field is wrong', async () => {
  request.mockResolvedValue(
    new Response(null, { status: HttpStatus.INTERNAL_SERVER_ERROR }),
  );
  await renderWithIntl(<SignUpPage />);
  await userEvent.type(email(), 'ana@example.com');
  await userEvent.type(password(), 'green-fox-in-the-garage{Enter}');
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
