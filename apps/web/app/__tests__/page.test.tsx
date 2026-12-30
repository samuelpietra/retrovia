import { screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderWithIntl } from '@/test/render-with-intl';
import HomePage from '../page';

vi.mock('next/navigation', () => ({ useRouter: vi.fn() }));
vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));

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
