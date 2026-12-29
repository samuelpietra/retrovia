import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import { setLocale } from '@/i18n/set-locale';
import { renderWithIntl } from '@/test/render-with-intl';
import { LanguageSwitcher } from '../language-switcher';

vi.mock('@/i18n/set-locale', () => ({ setLocale: vi.fn() }));

beforeEach(() => {
  vi.mocked(setLocale).mockReset();
});

function option(name: string) {
  return screen.getByRole('radio', { name });
}

test('marks the current language and names each one in itself', async () => {
  await renderWithIntl(<LanguageSwitcher />, 'pt-BR');

  expect(screen.getByRole('radiogroup', { name: 'Idioma' })).toBeDefined();
  expect(option('Português').getAttribute('aria-checked')).toBe('true');
  expect(option('Português').getAttribute('lang')).toBe('pt-BR');
  expect(option('English').getAttribute('aria-checked')).toBe('false');
});

test('takes one choice at a time', async () => {
  const saving = Promise.withResolvers<void>();
  vi.mocked(setLocale).mockReturnValue(saving.promise);
  await renderWithIntl(<LanguageSwitcher />);

  await userEvent.click(option('Português'));
  expect(option('Português').getAttribute('aria-checked')).toBe('true');
  await userEvent.click(option('English'));

  expect(vi.mocked(setLocale).mock.calls).toEqual([['pt-BR']]);
  saving.resolve();
});

test('goes back and says so when the choice is not saved', async () => {
  vi.mocked(setLocale).mockRejectedValue(new Error('offline'));
  await renderWithIntl(<LanguageSwitcher />);

  await userEvent.click(option('Português'));

  expect((await screen.findByRole('alert')).textContent).toBe(
    'The language did not change. Try again.',
  );
  expect(option('English').getAttribute('aria-checked')).toBe('true');
});
