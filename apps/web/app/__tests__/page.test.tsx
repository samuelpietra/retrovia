import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { getQueryClient } from '@/lib/api/query-client';
import { renderWithIntl } from '@/test/render-with-intl';
import HomePage from '../page';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

beforeEach(() => {
  vi.stubGlobal('fetch', () =>
    Promise.reject(new TypeError('Failed to fetch')),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  router.replace.mockReset();
  getQueryClient().clear();
});

test.each([
  ['en', 'Car logbook', 'The road so far.'],
  ['pt-BR', 'Diário de bordo do carro', 'A estrada até aqui.'],
] as const)(
  'introduces the product in %s',
  async (locale, descriptor, tagline) => {
    await renderWithIntl(<HomePage />, locale);

    expect(screen.getByRole('heading', { name: 'Retrovia' })).toBeDefined();
    expect(screen.getByText(descriptor)).toBeDefined();
    expect(screen.getByText(tagline)).toBeDefined();
  },
);

test('takes someone who is signed in to their cars', async () => {
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ email: 'ana@example.com' })),
  );
  await renderWithIntl(<HomePage />);

  await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith('/cars'));
});
