import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { redirect } from 'next/navigation';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { HttpStatus } from '@/lib/api/http-status';
import { getQueryClient } from '@/lib/api/query-client';
import { getLinkTokenCookie } from '@/lib/security/link-token';
import { renderWithIntl } from '@/test/render-with-intl';
import EntranceLayout from '../../../layout';
import NewPasswordPage from '../page';

vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('redirected');
  }),
}));

vi.mock('next/headers', () => ({
  cookies: () =>
    Promise.resolve({
      get: (name: string) =>
        name === getLinkTokenCookie('this-link') && token
          ? { value: token }
          : undefined,
    }),
}));

let token: string | undefined;
const request = vi.fn<typeof fetch>();

beforeEach(() => {
  token = 'a-token';
  request.mockReset();
  vi.stubGlobal('fetch', request);
});
afterEach(() => vi.unstubAllGlobals());

const openPage = (link = 'this-link') =>
  NewPasswordPage({ params: Promise.resolve({ link: [link] }) });
const password = () => screen.getByLabelText<HTMLInputElement>('Password');

async function change(secret: string) {
  await renderWithIntl(<EntranceLayout>{await openPage()}</EntranceLayout>);
  await userEvent.type(password(), secret);
  await userEvent.click(
    screen.getByRole('button', { name: 'Change password' }),
  );
}

test('changes the password, and keeps neither it nor the old data', async () => {
  getQueryClient().setQueryData(['cars'], ['from the session that ended']);
  request.mockResolvedValue(new Response(null, { status: 204 }));
  await change('green-fox-in-the-garage');

  const title = await screen.findByRole('heading', {
    name: 'Password changed',
  });
  expect(document.activeElement).toBe(title);
  expect(
    screen.getByRole('link', { name: 'Sign in' }).getAttribute('href'),
  ).toBe('/sign-in');
  expect(request.mock.calls[0]).toMatchObject([
    '/api/accounts/password',
    {
      body: JSON.stringify({
        token: 'a-token',
        password: 'green-fox-in-the-garage',
      }),
    },
  ]);
  expect(getQueryClient().getQueryData(['cars'])).toBeUndefined();
  await vi.waitFor(() =>
    expect(getQueryClient().getMutationCache().getAll()).toEqual([]),
  );
});

test('an expired link leads to another', async () => {
  request.mockResolvedValue(new Response(null, { status: HttpStatus.GONE }));
  await change('green-fox-in-the-garage');

  await screen.findByRole('heading', { name: 'Link expired' });
  expect(
    screen
      .getByRole('link', { name: 'Ask for another link' })
      .getAttribute('href'),
  ).toBe('/forgot-password');
  // The password doesn't stay in memory.
  await vi.waitFor(() =>
    expect(getQueryClient().getMutationCache().getAll()).toEqual([]),
  );
});

test('an old answer leaves when the password changes', async () => {
  request.mockResolvedValue(
    new Response(null, { status: HttpStatus.TOO_MANY_REQUESTS }),
  );
  await change('green-fox-in-the-garage');
  await screen.findByText('Too many tries. Try again later');

  await userEvent.type(password(), 's');
  expect(screen.queryByText('Too many tries. Try again later')).toBeNull();
});

test('shows what only the API can refuse in the password', async () => {
  request.mockResolvedValue(
    Response.json(
      { errors: [{ field: 'password', code: 'common_password' }] },
      { status: HttpStatus.UNPROCESSABLE_ENTITY },
    ),
  );
  await change('Password@123');

  expect(await screen.findByText('This password is too common')).toBeDefined();
  expect(document.activeElement).toBe(password());
});

test('never uses the token of another link', async () => {
  await expect(openPage('another-link')).rejects.toThrow('redirected');
  expect(redirect).toHaveBeenCalledWith('/forgot-password');
});

test('without a link, takes the person to ask for one', async () => {
  token = undefined;

  await expect(openPage()).rejects.toThrow('redirected');
  expect(redirect).toHaveBeenCalledWith('/forgot-password');
});
