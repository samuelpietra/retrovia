import { expect, test, type Page } from '@playwright/test';
import { enter } from '../enter.ts';

/** Two taps this close are one double tap, and the form ignores the second. */
const DOUBLE_TAP_MS = 450;

async function logVisit(page: Page, date: string, odometer: string) {
  await page.getByRole('link', { name: 'Log a visit Volkswagen Fox' }).click();
  await page.getByLabel('Date').fill(date);
  await page.getByRole('textbox', { name: 'Odometer' }).fill(odometer);
  await page.getByRole('button', { name: 'Continue' }).click();

  const sheet = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Engine' }).click();
  await sheet.getByRole('button', { name: 'Oil change' }).click();
  await sheet.getByRole('button', { name: 'Add' }).click();
  for (const button of ['Continue', 'Save visit']) {
    await page.waitForTimeout(DOUBLE_TAP_MS);
    await page.getByRole('button', { name: button }).click();
  }
  await expect(page).toHaveURL('/cars');
}

test('a visit updates the odometer of the car, and an older one does not', async ({
  page,
}) => {
  await enter(page);
  await page.getByRole('textbox', { name: 'Make' }).fill('Volkswagen');
  await page.getByRole('textbox', { name: 'Model' }).fill('Fox');
  await page.getByRole('textbox', { name: 'Year built' }).fill('2017');
  await page.getByRole('textbox', { name: 'Odometer' }).fill('80000');
  await page.getByRole('radio', { name: 'Flex' }).click();
  await page.getByRole('button', { name: 'Save car' }).click();
  const car = page.getByRole('main').getByRole('listitem');
  await expect(car).toContainText('80,000');

  await logVisit(page, '2026-03-10', '88104');
  await expect(car).toContainText('88,104');

  await logVisit(page, '2020-03-10', '41000');
  await expect(page.getByRole('status')).toContainText('41,000');
  await expect(car).toContainText('88,104');
});
