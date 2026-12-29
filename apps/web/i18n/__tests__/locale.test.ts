import { expect, test } from 'vitest';
import { resolveLocale } from '../locale';

test.each([
  ['pt-BR,pt;q=0.9,en;q=0.8', 'pt-BR'],
  ['pt-PT', 'pt-BR'],
  ['en-GB,en;q=0.9', 'en'],
  ['de,pt;q=0.5', 'pt-BR'],
  ['en;q=0.5,pt;q=0.9', 'pt-BR'],
  ['ja', 'en'],
  ['*', 'en'],
  [null, 'en'],
])('a browser that asks for %s gets %s', (acceptLanguage, locale) => {
  expect(resolveLocale(undefined, acceptLanguage)).toBe(locale);
});

test('the chosen language wins over the browser', () => {
  expect(resolveLocale('en', 'pt-BR')).toBe('en');
});

test('a cookie with an unknown language is ignored', () => {
  expect(resolveLocale('xx', 'pt-BR')).toBe('pt-BR');
});
