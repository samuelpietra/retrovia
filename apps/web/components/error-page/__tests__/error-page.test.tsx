import { Component, type ReactNode } from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ApiProvider } from '@/components/api-provider';
import { useCheckHealth } from '@/lib/api/generated/client';
import { getQueryClient } from '@/lib/api/query-client';
import { renderWithIntl } from '@/test/render-with-intl';
import { ErrorPage } from '..';

/** Does what Next.js does around every screen. */
class Boundary extends Component<{ children: ReactNode }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? (
      <ErrorPage retry={() => this.setState({ failed: false })} />
    ) : (
      this.props.children
    );
  }
}

function ScreenThatNeedsTheApi() {
  const { data } = useCheckHealth({ query: { throwOnError: true, retry: 0 } });
  return data && <h1>The screen</h1>;
}

let answer: () => Promise<Response>;

beforeEach(() => {
  // React reports every error a boundary catches.
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  getQueryClient().clear();
  vi.stubGlobal('fetch', () => answer());
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function open() {
  return renderWithIntl(
    <Boundary>
      <ApiProvider>
        <ScreenThatNeedsTheApi />
      </ApiProvider>
    </Boundary>,
  );
}

test.each([
  ['breaks', () => Promise.resolve(new Response('stack', { status: 500 }))],
  ['does not answer', () => Promise.reject(new TypeError('Failed to fetch'))],
])('when the API %s, the screen opens on a later try', async (_, failure) => {
  answer = failure;
  await open();
  const title = await screen.findByRole('heading', {
    name: 'Something went wrong',
  });
  expect(document.activeElement).toBe(title);
  expect(document.body.textContent).not.toMatch(/stack|fetch|500/);

  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await screen.findByRole('heading', { name: 'Something went wrong' });

  answer = () => Promise.resolve(Response.json({ status: 'ok' }));
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(
    await screen.findByRole('heading', { name: 'The screen' }),
  ).toBeDefined();
});

test('has no accessibility violation axe can find', async () => {
  await renderWithIntl(<ErrorPage retry={() => undefined} />);

  expect((await axe.run(document.body)).violations).toEqual([]);
});
