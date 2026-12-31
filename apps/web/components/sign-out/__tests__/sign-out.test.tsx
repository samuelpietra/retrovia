import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ApiProvider } from '@/components/api-provider';
import { HttpStatus } from '@/lib/api/http-status';
import { getQueryClient } from '@/lib/api/query-client';
import { renderWithIntl } from '@/test/render-with-intl';
import { SignOut } from '../sign-out';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

let signOutStatus: number;

beforeEach(() => {
  signOutStatus = HttpStatus.NO_CONTENT;
  router.replace.mockReset();
  getQueryClient().clear();
  vi.stubGlobal('fetch', () =>
    Promise.resolve(new Response(null, { status: signOutStatus })),
  );
});
afterEach(() => vi.unstubAllGlobals());

function open() {
  return renderWithIntl(
    <ApiProvider>
      <SignOut />
    </ApiProvider>,
  );
}

async function signOut() {
  await open();
  await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  await userEvent.click(
    within(screen.getByRole('alertdialog')).getByRole('button', {
      name: 'Sign out',
    }),
  );
}

// 401: the session ended before.
test.each([HttpStatus.NO_CONTENT, HttpStatus.UNAUTHORIZED])(
  'after a %i, nothing of the person stays in the browser',
  async (status) => {
    signOutStatus = status;
    getQueryClient().setQueryData(['cars'], ['a car']);
    await signOut();

    await vi.waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith('/sign-in'),
    );
    expect(getQueryClient().getQueryData(['cars'])).toBeUndefined();
  },
);

test('says so when the person is still signed in', async () => {
  signOutStatus = HttpStatus.INTERNAL_SERVER_ERROR;
  await signOut();

  expect(await screen.findByText(/Something went wrong/)).toBeDefined();
  expect(router.replace).not.toHaveBeenCalled();
});

test('changing their mind keeps the person signed in', async () => {
  await open();
  await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  await userEvent.click(screen.getByRole('button', { name: 'Stay' }));

  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(router.replace).not.toHaveBeenCalled();
});
