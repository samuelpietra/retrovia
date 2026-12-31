import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { getQueryClient } from '@/lib/api/query-client';
import { HttpStatus } from '@/lib/api/http-status';
import { renderWithIntl } from '@/test/render-with-intl';
import { fox } from '../../../../__fixtures__/cars';
import CarsLayout from '../../../../layout';
import { oldVisit, visit } from '../../__fixtures__/visits';
import VisitPage from '../page';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

beforeEach(() => {
  router.replace.mockReset();
  getQueryClient().clear();
});
afterEach(() => vi.unstubAllGlobals());

async function open(
  shown: typeof visit | Response,
  locale?: Parameters<typeof renderWithIntl>[1],
) {
  vi.stubGlobal('fetch', (url: string) =>
    Promise.resolve(
      !url.includes('service-visits')
        ? Response.json(fox)
        : shown instanceof Response
          ? shown
          : Response.json(shown),
    ),
  );
  const params = Promise.resolve({ carId: fox.id, id: visit.id });
  await renderWithIntl(
    <CarsLayout>
      {await VisitPage({ params, searchParams: Promise.resolve({}) })}
    </CarsLayout>,
    locale,
  );
}

test('shows everything that was logged, in the time of the visit', async () => {
  await open(visit);

  await screen.findByText('Dec 22, 2026, 2:30 PM');
  screen.getByText('88,104 km');
  screen.getByText('R$700.00');
  screen.getByText(/Brakes next time\s+Ask for Beto/);
  const [tires, discs, battery, bumper, labor] =
    screen.getAllByRole('listitem');
  within(tires!).getByText('Front and spare');
  within(tires!).getByText('Pirelli');
  // Unknown and free never look the same.
  within(discs!).getByText('Position not given');
  within(discs!).getByText('Not given');
  within(battery!).getByText('R$0.00');
  expect(within(battery!).queryByText('Position not given')).toBeNull();
  within(bumper!).getByText('Para-choque');
  expect(within(bumper!).queryByText('Position not given')).toBeNull();
  within(labor!).getByText('R$180.00');
});

test('what was not given leaves no trace', async () => {
  await open(oldVisit, 'pt-BR');

  await screen.findByText('01 dez 2024');
  screen.getByText('62.834 km');
  screen.getByText('Não informado');
  expect(screen.queryByText(/R\$/)).toBeNull();
  expect(screen.queryByRole('heading', { name: 'Observações' })).toBeNull();
  expect(screen.queryByRole('button')).toBeNull();
});

test('the shop opens in a map', async () => {
  await open(visit);

  await userEvent.click(
    await screen.findByRole('button', { name: /Oficina do Beto/ }),
  );

  const place = 'Oficina%20do%20Beto%2C%20Rua%20dos%20Mec%C3%A2nicos%2C%20120';
  expect(
    screen
      .getByRole('link', { name: 'Google Maps' })
      .getAttribute('href')
      ?.endsWith(place),
  ).toBe(true);
  expect(
    screen.getByRole('link', { name: 'Waze' }).getAttribute('href'),
  ).toContain(place);
});

test('goes back to the history of the car', async () => {
  await open(visit);

  const back = await screen.findByRole('link', { name: 'History' });
  expect(back.getAttribute('href')).toBe(`/cars/${fox.id}/history`);
});

test('has no accessibility violation axe can find', async () => {
  await open(visit);
  await screen.findByRole('list');

  expect((await axe.run(document.body)).violations).toEqual([]);
});

test('without a session, goes to sign in', async () => {
  await open(new Response(null, { status: HttpStatus.UNAUTHORIZED }));

  await vi.waitFor(() =>
    expect(router.replace).toHaveBeenCalledWith('/sign-in'),
  );
});
