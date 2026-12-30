import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { HttpStatus } from '@/lib/api/http-status';
import { renderWithIntl, withIntl } from '@/test/render-with-intl';
import EntranceLayout from '../layout';
import SignInPage from '../sign-in/page';
import SignUpPage from '../sign-up/page';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));

beforeEach(() =>
  vi.stubGlobal('fetch', () =>
    Promise.resolve(new Response(null, { status: HttpStatus.UNAUTHORIZED })),
  ),
);
afterEach(() => vi.unstubAllGlobals());

const inLayout = (page: 'signIn' | 'signUp') =>
  withIntl(
    <EntranceLayout>
      {page === 'signIn' ? <SignInPage key="in" /> : <SignUpPage key="up" />}
    </EntranceLayout>,
  );

test('the email goes along to the other screen, and the password does not', async () => {
  const { rerender } = await renderWithIntl(await inLayout('signIn'));
  await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com');
  await userEvent.type(screen.getByLabelText('Password'), 'a-secret');

  rerender(await withIntl(await inLayout('signUp')));

  const title = await screen.findByRole('heading', { name: 'Sign up' });
  expect(document.activeElement).toBe(title);
  expect(screen.getByLabelText<HTMLInputElement>('Email').value).toBe(
    'ana@example.com',
  );
  expect(screen.getByLabelText<HTMLInputElement>('Password').value).toBe('');
});

test('an email that is not valid still says so on the other screen', async () => {
  const { rerender } = await renderWithIntl(await inLayout('signIn'));
  await userEvent.type(screen.getByLabelText('Email'), 'ana@');
  await userEvent.tab();
  expect(await screen.findByText('Invalid email')).toBeDefined();

  rerender(await withIntl(await inLayout('signUp')));

  await screen.findByRole('heading', { name: 'Sign up' });
  expect(await screen.findByText('Invalid email')).toBeDefined();
});
