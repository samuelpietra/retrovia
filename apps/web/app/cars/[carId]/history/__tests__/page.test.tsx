import { useEffect } from 'react';
import { screen, within } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { HttpStatus } from '@/lib/api/http-status';
import { getQueryClient } from '@/lib/api/query-client';
import { renderWithIntl } from '@/test/render-with-intl';
import { fox, mustang } from '../../../__fixtures__/cars';
import { useSavedVisit } from '../../../_hooks/use-saved-visit';
import CarsLayout from '../../../layout';
import { oldVisit, visit } from '../../service-visits/__fixtures__/visits';
import HistoryPage from '../page';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

beforeEach(() => {
  router.replace.mockReset();
  getQueryClient().clear();
});
afterEach(() => vi.unstubAllGlobals());

async function open(
  visits: (typeof visit)[] | Response,
  {
    car = fox,
    locale,
  }: { car?: typeof fox; locale?: Parameters<typeof renderWithIntl>[1] } = {},
) {
  vi.stubGlobal('fetch', (url: string) =>
    Promise.resolve(
      !url.includes('service-visits')
        ? Response.json(car)
        : visits instanceof Response
          ? visits
          : Response.json(visits),
    ),
  );
  const params = Promise.resolve({ carId: car.id });
  await renderWithIntl(
    <CarsLayout>
      <JustSaved />
      {await HistoryPage({ params, searchParams: Promise.resolve({}) })}
    </CarsLayout>,
    locale,
  );
}

test('groups the visits by year, in the order of the API', async () => {
  const sameYear = { ...visit, id: `${visit.id}2`, date: '2026-01-05' };
  await open([visit, sameYear, oldVisit]);

  const years = await screen.findAllByRole('heading', { level: 2 });
  expect(years.map((year) => year.textContent)).toEqual(['2026', '2024']);
  const [thisYear, before] = screen.getAllByRole('list');
  expect(
    within(thisYear!)
      .getAllByRole('link')
      .map((link) => link.textContent),
  ).toEqual([
    'Service Dec 22, 2:30 PM 88,104 km',
    'Service Jan 05, 2:30 PM 88,104 km',
  ]);
  // Nobody knows the time of this one.
  expect(within(before!).getByRole('link').textContent).toBe(
    'Service Dec 01 62,834 km',
  );
});

test('each visit opens', async () => {
  await open([visit]);

  const ticket = await screen.findByRole('link', { name: /^Service/ });
  expect(ticket.getAttribute('href')).toBe(
    `/cars/${fox.id}/service-visits/${visit.id}`,
  );
});

test('writes the date and the odometer in the language of the person', async () => {
  await open([visit, oldVisit], { locale: 'pt-BR' });

  await screen.findByRole('link', {
    name: 'Revisão 22 dez, 14:30 88.104 km',
  });
  screen.getByRole('link', { name: 'Revisão 01 dez 62.834 km' });
});

test('shows a car in miles in miles', async () => {
  const inMiles = { ...visit, odometer: mustang.odometer };
  await open([inMiles], { car: mustang });

  await screen.findByRole('link', { name: /50,000 mi$/ });
});

test('without a visit, leads to the first one', async () => {
  await open([]);

  await screen.findByText('No visits yet');
  expect(
    screen.getByRole('link', { name: 'Log a visit' }).getAttribute('href'),
  ).toBe(`/cars/${fox.id}/service-visits/new`);
});

test('whoever reads the history already knows that the visit was saved', async () => {
  await open([visit]);

  await screen.findByRole('link', { name: /^Service/ });
  expect(screen.queryByText('still announced')).toBeNull();
});

test('has no accessibility violation axe can find', async () => {
  await open([visit, oldVisit]);
  await screen.findAllByRole('list');

  expect((await axe.run(document.body)).violations).toEqual([]);
});

test('without a session, goes to sign in', async () => {
  await open(new Response(null, { status: HttpStatus.UNAUTHORIZED }));

  await vi.waitFor(() =>
    expect(router.replace).toHaveBeenCalledWith('/sign-in'),
  );
  expect(screen.queryByRole('heading')).toBeNull();
});

/** Someone who just saved a visit, and would still be told so. */
function JustSaved() {
  const [saved, setSaved] = useSavedVisit();
  useEffect(() => setSaved({ carId: fox.id, visit }), [setSaved]);
  return saved ? 'still announced' : null;
}
