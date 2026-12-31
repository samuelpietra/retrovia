import { Component, useEffect, type ReactNode } from 'react';
import { screen, within } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { HttpStatus } from '@/lib/api/http-status';
import { getListCarsQueryKey } from '@/lib/api/generated/client';
import { getQueryClient } from '@/lib/api/query-client';
import { renderWithIntl } from '@/test/render-with-intl';
import { fox, mustang } from '../__fixtures__/cars';
import { visit } from '../[carId]/service-visits/__fixtures__/visits';
import { useSavedVisit } from '../_hooks/use-saved-visit';
import CarsLayout from '../layout';
import CarsPage from '../page';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

let answer: () => Response;
beforeEach(() => {
  router.replace.mockReset();
  getQueryClient().clear();
  vi.stubGlobal('fetch', () => Promise.resolve(answer()));
});
afterEach(() => vi.unstubAllGlobals());

const open = () =>
  renderWithIntl(
    <CarsLayout>
      <CarsPage />
    </CarsLayout>,
  );

test('shows each car with its own unit', async () => {
  answer = () => Response.json([fox, mustang]);
  await open();

  const [first, second] = await screen.findAllByRole('listitem');
  within(first!).getByRole('heading', { name: 'Volkswagen Fox' });
  within(first!).getByText('Connect 1.6, 2017/18');
  within(first!).getByText('RTV1A23');
  within(first!).getByText('88,104 km');
  within(second!).getByText('1967/67');
  within(second!).getByText('50,000 mi');
  expect(router.replace).not.toHaveBeenCalled();
});

test('has no accessibility violation axe can find', async () => {
  answer = () => Response.json([fox, mustang]);
  await open();
  await screen.findByRole('list');

  expect((await axe.run(document.body)).violations).toEqual([]);
});

test.each([
  [/^Log a visit ?Volkswagen Fox/, `/cars/${fox.id}/service-visits/new`],
  [/^History ?Volkswagen Fox/, `/cars/${fox.id}/history`],
])('each car has its own link: %s', async (name, path) => {
  answer = () => Response.json([fox, mustang]);
  await open();

  const link = await screen.findByRole('link', { name });
  expect(link.getAttribute('href')).toBe(path);
});

test('says that a visit was saved, and opens it', async () => {
  answer = () => Response.json([fox]);
  await renderWithIntl(
    <CarsLayout>
      <JustSaved />
      <CarsPage />
    </CarsLayout>,
  );

  const link = await screen.findByRole('link', { name: /saved/i });
  expect(link.getAttribute('href')).toBe(
    `/cars/${fox.id}/service-visits/${visit.id}`,
  );
});

test.each([
  ['no car yet', () => Response.json([]), '/cars/new'],
  [
    'no session',
    () => new Response(null, { status: HttpStatus.UNAUTHORIZED }),
    '/sign-in',
  ],
])('with %s, leaves for the right screen', async (_, response, path) => {
  answer = response;
  await open();

  await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith(path));
  expect(screen.queryByRole('list')).toBeNull();
});

test('an old empty list that fails to load again is not a person without cars', async () => {
  const client = getQueryClient();
  client.setQueryData(getListCarsQueryKey(), []);
  await client.invalidateQueries({ queryKey: getListCarsQueryKey() });
  answer = () => new Response(null, { status: HttpStatus.BAD_REQUEST });
  vi.spyOn(console, 'error').mockImplementation(() => {});

  await renderWithIntl(
    <ErrorBoundary>
      <CarsLayout>
        <CarsPage />
      </CarsLayout>
    </ErrorBoundary>,
  );

  await screen.findByText('broken');
  expect(router.replace).not.toHaveBeenCalled();
});

function JustSaved() {
  const [, setSaved] = useSavedVisit();
  useEffect(() => setSaved({ carId: fox.id, visit }), [setSaved]);
  return null;
}

class ErrorBoundary extends Component<{ children: ReactNode }> {
  state = { broken: false };
  static getDerivedStateFromError = () => ({ broken: true });
  render() {
    return this.state.broken ? 'broken' : this.props.children;
  }
}
