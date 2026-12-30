import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { redirect } from 'next/navigation';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { HttpStatus } from '@/lib/api/http-status';
import { LINK_TOKEN_COOKIE } from '@/lib/security/link-token';
import { renderWithIntl } from '@/test/render-with-intl';
import ConfirmEmailPage from '../page';

vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('redirected');
  }),
}));

vi.mock('next/headers', () => ({
  cookies: () =>
    Promise.resolve({
      get: (name: string) =>
        name === LINK_TOKEN_COOKIE && token ? { value: token } : undefined,
    }),
}));

const TOKEN = 'a-token';
let token: string | undefined;
const request = vi.fn<typeof fetch>();

beforeEach(() => {
  token = TOKEN;
  request.mockReset();
  vi.stubGlobal('fetch', request);
});
afterEach(() => vi.unstubAllGlobals());

function answer(status: number) {
  request.mockResolvedValueOnce(new Response(null, { status }));
}

async function open() {
  await renderWithIntl(await ConfirmEmailPage());
}

test.each([
  ['the browser that signed up', true, '/'],
  ['another browser', false, '/sign-in'],
])('activates the account and leads %s on', async (_, signedIn, next) => {
  request.mockResolvedValueOnce(Response.json({ signedIn }));
  await open();

  const title = await screen.findByRole('heading', { name: 'Email confirmed' });
  expect(document.activeElement).toBe(title);
  const button = screen.getByRole('link', { name: 'Sign in' });
  expect(button.getAttribute('href')).toBe(next);
  expect(request).toHaveBeenCalledOnce();
  expect(request.mock.calls[0]).toMatchObject([
    '/api/accounts/confirmation',
    { body: JSON.stringify({ token: TOKEN }) },
  ]);
});

test('sends one new link in place of an expired one', async () => {
  answer(HttpStatus.GONE);
  await open();
  const title = await screen.findByRole('heading', { name: 'Link expired' });
  expect(document.activeElement).toBe(title);

  const response = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(response.promise);
  const send = screen.getByRole('button', { name: 'Send another link' });
  await userEvent.click(send);
  await userEvent.click(send);
  response.resolve(new Response(null, { status: 202 }));
  await screen.findByText('Email sent. Open the new link.');
  await userEvent.click(send);

  expect(request).toHaveBeenCalledTimes(2);
  expect(request.mock.calls[1]).toMatchObject([
    '/api/accounts/confirmation-link',
    { body: JSON.stringify({ token: TOKEN }) },
  ]);
  expect(document.activeElement).toBe(send);
});

test('lets the person ask again when the new link was not sent', async () => {
  answer(HttpStatus.GONE);
  await open();
  const send = await screen.findByRole('button', { name: 'Send another link' });

  answer(HttpStatus.INTERNAL_SERVER_ERROR);
  await userEvent.click(send);
  await screen.findByText(/Something broke on our side/);

  answer(202);
  await userEvent.click(send);
  await screen.findByText('Email sent. Open the new link.');
  expect(screen.queryByText(/Something broke/)).toBeNull();
});

test('tries again when Retrovia did not answer', async () => {
  request.mockRejectedValueOnce(new TypeError('Failed to fetch'));
  await open();
  await screen.findByText(/Retrovia did not answer/);
  expect(screen.queryByRole('heading')).toBeNull();

  const retry = screen.getByRole('button', { name: 'Try again' });
  const response = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(response.promise);
  await userEvent.click(retry);
  expect(retry.getAttribute('aria-disabled')).toBe('true');
  response.resolve(
    new Response(null, { status: HttpStatus.INTERNAL_SERVER_ERROR }),
  );
  await screen.findByText(/Something broke on our side/);
  expect(document.activeElement).toBe(retry);

  request.mockResolvedValueOnce(Response.json({ signedIn: false }));
  await userEvent.click(retry);
  await screen.findByRole('heading', { name: 'Email confirmed' });
});

test('takes a person without a link to sign up', async () => {
  token = undefined;

  await expect(open()).rejects.toThrow('redirected');
  expect(redirect).toHaveBeenCalledWith('/sign-up');
  expect(request).not.toHaveBeenCalled();
});
