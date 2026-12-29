import { locales } from '@retrovia/shared';
import { expect, test } from 'vitest';
import { loadMessages } from '../messages';

function keysOf(messages: object, parent = ''): string[] {
  return Object.entries(messages).flatMap(([key, value]) =>
    typeof value === 'object'
      ? keysOf(value as object, `${parent}${key}.`)
      : `${parent}${key}`,
  );
}

test.each(locales)('%s has the same texts as English', async (locale) => {
  const english = keysOf(await loadMessages.en());

  expect(keysOf(await loadMessages[locale]()).sort()).toEqual(english.sort());
});
