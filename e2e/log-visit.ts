import { expect, type Page } from '@playwright/test';

/** Two taps this close are one double tap, and the form ignores the second. */
export const DOUBLE_TAP_MS = 450;

/** From the list of cars, and back to it, with an oil change. */
export async function logVisit(page: Page, date: string, odometer: string) {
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
