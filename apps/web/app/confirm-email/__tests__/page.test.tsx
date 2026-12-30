import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { redirect } from 'next/navigation';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { HttpStatus } from '@/lib/api/http-status';
import { renderWithIntl } from '@/test/render-with-intl';
import ConfirmEmailPage from '../page';

vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('redirected');
  }),
}));

const link = {
  account: '7e6f1b0a-4a55-4c0f-9a43-0c2f5a3f2b11',
  token: 'a-token',
};
const request = vi.fn<typeof fetch>();

beforeEach(() => {
  request.mockReset();
  vi.stubGlobal('fetch', request);
});
afterEach(() => vi.unstubAllGlobals());

function answer(status: number) {
  request.mockResolvedValueOnce(new Response(null, { status }));
}

async function open(searchParams: Record<string, string>) {
  await renderWithIntl(
    await ConfirmEmailPage({
      searchParams: Promise.resolve(searchParams),
    }),
  );
}

test.each([
  ['the browser that signed up', true, '/'],
  ['another browser', false, '/sign-in'],
])('activates the account and leads %s on', async (_, signedIn, next) => {
  request.mockResolvedValueOnce(Response.json({ signedIn }));
  await open(link);

  const title = await screen.findByRole('heading', { name: 'Email confirmed' });
  expect(document.activeElement).toBe(title);
  const button = screen.getByRole('link', { name: 'Sign in' });
  expect(button.getAttribute('href')).toBe(next);
  expect(request).toHaveBeenCalledOnce();
  expect(request.mock.calls[0]).toMatchObject([
    '/api/accounts/confirmation',
    { body: JSON.stringify({ accountId: link.account, token: link.token }) },
  ]);
});

test('sends one new link in place of an expired one', async () => {
  answer(HttpStatus.GONE);
  await open(link);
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
    { body: JSON.stringify({ accountId: link.account }) },
  ]);
  expect(document.activeElement).toBe(send);
});

test('lets the person ask again when the new link was not sent', async () => {
  answer(HttpStatus.GONE);
  await open(link);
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
  await open(link);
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

test.each([
  ['nothing', {}],
  ['half an account', { ...link, account: '7e6f1b0a' }],
])('takes a link with %s to sign up', async (_, searchParams) => {
  await expect(open(searchParams)).rejects.toThrow('redirected');
  expect(redirect).toHaveBeenCalledWith('/sign-up');
  expect(request).not.toHaveBeenCalled();
});
