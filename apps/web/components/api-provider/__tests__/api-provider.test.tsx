import { environmentManager, useQueryClient } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { ApiProvider } from '..';

afterEach(() => environmentManager.setIsServer(() => false));

function readClient() {
  return renderHook(() => useQueryClient(), { wrapper: ApiProvider }).result
    .current;
}

test('keeps the same cache across the whole visit', () => {
  expect(readClient()).toBe(readClient());
});

test('never shares a cache between two people on the server', () => {
  environmentManager.setIsServer(() => true);

  expect(readClient()).not.toBe(readClient());
});
