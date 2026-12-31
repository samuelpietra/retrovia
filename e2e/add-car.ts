import type { Page } from '@playwright/test';

/** Fills in the form of the first car. It ends on the list of cars. */
export async function addCar(page: Page) {
  await page.getByRole('textbox', { name: 'Make' }).fill('Volkswagen');
  await page.getByRole('textbox', { name: 'Model' }).fill('Fox');
  await page.getByRole('textbox', { name: 'Year built' }).fill('2017');
  await page.getByRole('textbox', { name: 'Odometer' }).fill('80000');
  await page.getByRole('radio', { name: 'Flex' }).click();
  await page.getByRole('button', { name: 'Save car' }).click();
}
