import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { HttpStatus } from '@/lib/api/http-status';
import { renderWithIntl } from '@/test/render-with-intl';
import EntranceLayout from '../../layout';
import ForgotPasswordPage from '../page';

const request = vi.fn<typeof fetch>();

beforeEach(() => {
  request.mockReset();
  vi.stubGlobal('fetch', request);
});
afterEach(() => vi.unstubAllGlobals());

const email = () => screen.getByLabelText<HTMLInputElement>('Email');
const sendButton = () => screen.getByRole('button', { name: 'Send link' });

async function ask(address: string) {
  await renderWithIntl(
    <EntranceLayout>
      <ForgotPasswordPage />
    </EntranceLayout>,
  );
  await userEvent.type(email(), address);
  await userEvent.click(sendButton());
}

test('asks for the link, and goes back to fix the email', async () => {
  request.mockResolvedValue(new Response(null, { status: 202 }));
  await ask('ana@exmaple.com');

  const title = await screen.findByRole('heading', {
    name: 'Check your email',
  });
  expect(document.activeElement).toBe(title);
  expect(request.mock.calls[0]).toMatchObject([
    '/api/accounts/password-link',
    { body: JSON.stringify({ email: 'ana@exmaple.com' }) },
  ]);

  await userEvent.click(
    screen.getByRole('button', { name: 'Change the email' }),
  );
  expect(document.activeElement).toBe(email());
  expect(email().value).toBe('ana@exmaple.com');
});

test('waits for a valid email', async () => {
  await ask('ana@');
  await userEvent.tab();

  expect(await screen.findByText('Invalid email')).toBeDefined();
  expect(sendButton().matches(':disabled')).toBe(true);
  expect(request).not.toHaveBeenCalled();
});

test('says that there were too many tries, until the email changes', async () => {
  request.mockResolvedValue(
    new Response(null, { status: HttpStatus.TOO_MANY_REQUESTS }),
  );
  await ask('ana@example.com');
  await screen.findByText('Too many tries. Try again later');

  await userEvent.type(email(), '.br');
  expect(screen.queryByText('Too many tries. Try again later')).toBeNull();
});
