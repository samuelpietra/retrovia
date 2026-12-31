import {
  type ServiceGroup,
  serviceGroups,
  services,
  servicesByGroup,
} from '@retrovia/shared/services';
import type { Locale } from '@retrovia/shared';
import { expect, test } from 'vitest';
import { loadMessages } from '@/i18n/messages';
import { searchServices } from '../search-services';

async function search(query: string, locale: Locale = 'pt-BR') {
  const { services: texts } = await loadMessages[locale]();
  const all = serviceGroups.flatMap((group: ServiceGroup) =>
    servicesByGroup[group].map((service) => ({
      service,
      group,
      name: texts.names[service],
      groupName: texts.groups[group],
      otherWords: texts.otherWords[service],
    })),
  );
  return searchServices(all, query, texts.emptyWords).map(
    ({ service }) => service,
  );
}

test.each([
  ['oleo', 'oil_change'],
  ['Troca de óleo', 'oil_change'],
  ['trocar pneus', 'tires'],
  ['pastilha', 'brake_pads'],
  ['farol', 'light_bulbs'],
  ['para-brisa', 'wiper_blades'],
  ['geometria', 'wheel_alignment'],
])('"%s" finds the right service first', async (query, service) => {
  expect((await search(query))[0]).toBe(service);
});

test('an English word finds it in English', async () => {
  expect((await search('headlights', 'en'))[0]).toBe('light_bulbs');
});

test('an empty search has everything, and nonsense has nothing', async () => {
  expect(await search(' ')).toHaveLength(services.length);
  expect(await search('???')).toEqual([]);
  expect(await search('teto solar')).toEqual([]);
});
