import { beforeEach, expect, test, vi } from 'vitest';
import { setLocale } from '../set-locale';

const set = vi.fn();
vi.mock('next/headers', () => ({ cookies: () => Promise.resolve({ set }) }));

beforeEach(() => {
  set.mockReset();
});

test('keeps the choice in a cookie', async () => {
  await setLocale('pt-BR');

  expect(set).toHaveBeenCalledWith('locale', 'pt-BR', expect.anything());
});

test('refuses a language the app does not have', async () => {
  await expect(setLocale('xx')).rejects.toThrow('Unsupported locale');
  expect(set).not.toHaveBeenCalled();
});
