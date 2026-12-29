import type { ReactNode } from 'react';
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import {
  useCreateVehicle,
  useListVehicles,
} from '../__fixtures__/sample/generated/client';
import { createQueryClient } from '../query-client';
import { HttpStatus } from '../http-status';

const ONE_MINUTE = 60_000;
const request = vi.fn<typeof fetch>();
let wrapper: (props: { children: ReactNode }) => ReactNode;

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.stubGlobal('fetch', request);
  request.mockReset();
  request.mockImplementation(() => Promise.resolve(Response.json([])));

  const client = createQueryClient();
  wrapper = ({ children }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function refuseWith(status: number) {
  request.mockImplementation(() =>
    Promise.resolve(Response.json({ statusCode: status }, { status })),
  );
}

function countReads() {
  return request.mock.calls.filter(([, options]) => options?.method === 'GET')
    .length;
}

async function openList() {
  const list = renderHook(() => useListVehicles(), { wrapper });
  await waitFor(() => expect(list.result.current.isFetching).toBe(false));
  return list;
}

test('reads the same data once while it is fresh', async () => {
  (await openList()).unmount();
  await openList();

  expect(countReads()).toBe(1);
});

test('reads the data again after a minute', async () => {
  (await openList()).unmount();
  vi.advanceTimersByTime(ONE_MINUTE);
  await openList();

  expect(countReads()).toBe(2);
});

test('reads the data again after an action that makes it outdated', async () => {
  await openList();
  const create = renderHook(() => useCreateVehicle(), { wrapper });

  await create.result.current.mutateAsync({ data: { name: 'Civic' } });

  expect(countReads()).toBe(2);
});

test('keeps the data when the action is refused', async () => {
  await openList();
  const create = renderHook(() => useCreateVehicle(), { wrapper });
  refuseWith(HttpStatus.CONFLICT);

  await expect(
    create.result.current.mutateAsync({ data: { name: 'Civic' } }),
  ).rejects.toMatchObject({ status: HttpStatus.CONFLICT });

  expect(countReads()).toBe(1);
});

test('does not repeat a request the API refused', async () => {
  refuseWith(HttpStatus.NOT_FOUND);
  const { result } = await openList();

  expect(result.current.error).toMatchObject({ status: HttpStatus.NOT_FOUND });
  expect(countReads()).toBe(1);
});

test('repeats a request up to three times when the API breaks', async () => {
  refuseWith(HttpStatus.SERVICE_UNAVAILABLE);
  const { result } = renderHook(() => useListVehicles(), { wrapper });
  await vi.advanceTimersByTimeAsync(ONE_MINUTE);

  expect(result.current.error).toMatchObject({
    status: HttpStatus.SERVICE_UNAVAILABLE,
  });
  expect(countReads()).toBe(4);
});

test('an action fails at once without a connection', async () => {
  onlineManager.setOnline(false);
  request.mockRejectedValue(new TypeError('Failed to fetch'));
  const create = renderHook(() => useCreateVehicle(), { wrapper });
  create.result.current.mutate({ data: { name: 'Civic' } });

  await waitFor(() => expect(create.result.current.isError).toBe(true));
  onlineManager.setOnline(true);
});
