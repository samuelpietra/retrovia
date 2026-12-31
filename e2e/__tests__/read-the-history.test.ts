import { expect, test } from '@playwright/test';
import { addCar } from '../add-car.ts';
import { enter } from '../enter.ts';
import { logVisit } from '../log-visit.ts';

test('the visits of a car are listed by year, newest first, and each one opens', async ({
  page,
}) => {
  await enter(page);
  await addCar(page);
  const openHistory = page.getByRole('link', {
    name: 'History Volkswagen Fox',
  });

  await openHistory.click();
  await expect(page.getByRole('main')).toContainText('No visits yet');
  await page.getByRole('link', { name: 'Volkswagen Fox' }).click();

  // The older one is logged last.
  await logVisit(page, '2026-03-10', '88104');
  await logVisit(page, '2025-08-02', '70214');
  await openHistory.click();

  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    '2026',
    '2025',
  ]);
  const tickets = page.getByRole('main').getByRole('listitem');
  await expect(tickets).toHaveText([/Mar 10.*88,104/, /Aug 02.*70,214/]);

  await tickets.last().getByRole('link').click();
  await expect(page.getByRole('main')).toContainText('Aug 02, 2025');
  await expect(page.getByRole('main')).toContainText('Oil change');

  await page.getByRole('link', { name: 'History' }).click();
  await expect(tickets).toHaveCount(2);
});
