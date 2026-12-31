import { expect, test, type Page } from '@playwright/test';
import { enter } from '../enter.ts';

/** Two taps this close are one double tap, and the form ignores the second. */
const DOUBLE_TAP_MS = 450;

async function goOn(page: Page, button = 'Continue') {
  await page.waitForTimeout(DOUBLE_TAP_MS);
  await page.getByRole('button', { name: button }).click();
}

/** Someone with one car, on the form of its first visit. */
async function startVisit(page: Page) {
  await enter(page);
  await page.getByRole('textbox', { name: 'Make' }).fill('Volkswagen');
  await page.getByRole('textbox', { name: 'Model' }).fill('Fox');
  await page.getByRole('textbox', { name: 'Year built' }).fill('2017');
  await page.getByRole('textbox', { name: 'Odometer' }).fill('80000');
  await page.getByRole('radio', { name: 'Flex' }).click();
  await page.getByRole('button', { name: 'Save car' }).click();
  await page.getByRole('link', { name: 'Log a visit Volkswagen Fox' }).click();
}

async function sayWhen(page: Page) {
  await page.getByLabel('Date').fill('2026-03-10');
  await page.getByRole('textbox', { name: 'Odometer' }).fill('88104');
  await page.getByRole('textbox', { name: 'Shop' }).fill('Oficina do Beto');
  await page
    .getByRole('textbox', { name: 'Address' })
    .fill('Rua dos Mecânicos, 120');
  await goOn(page);
}

test('a visit with three services is saved and opens with its total', async ({
  page,
}) => {
  await startVisit(page);
  await sayWhen(page);

  const sheet = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Search services' }).click();
  await page.keyboard.type('tyres');
  await sheet.getByRole('button', { name: /^Tire replacement/ }).click();
  await sheet.getByRole('button', { name: 'Add' }).click();
  await expect(sheet.getByText('Choose where')).toBeVisible();
  await sheet.getByText('Rear left').click();
  await sheet.getByRole('textbox', { name: 'Cost' }).fill('52000');
  await sheet.getByRole('button', { name: 'Add' }).click();

  await page.getByRole('button', { name: 'Engine' }).click();
  await sheet.getByRole('button', { name: 'Oil change' }).click();
  await sheet.getByRole('button', { name: 'Add' }).click();

  await page.getByRole('button', { name: 'Other' }).click();
  await sheet.getByRole('button', { name: 'Create a service' }).click();
  await sheet
    .getByRole('textbox', { name: 'Service name' })
    .fill('Para-choque');
  await sheet.getByRole('button', { name: 'Add', exact: true }).click();

  await page.getByRole('button', { name: 'Add labor' }).click();
  await sheet.getByRole('textbox', { name: 'Cost' }).fill('18000');
  await sheet.getByRole('button', { name: 'Add' }).click();
  await goOn(page);

  await expect(page.getByRole('button', { name: /3 services/ })).toContainText(
    '700.00',
  );
  await goOn(page, 'Save visit');

  await expect(page).toHaveURL('/cars');
  await page.getByRole('link', { name: /Visit saved/ }).click();
  const main = page.getByRole('main');
  await expect(main).toContainText('Mar 10, 2026');
  await expect(main).toContainText('700.00');
  await expect(main).toContainText('Rear left');
  await expect(
    main.getByRole('listitem').filter({ hasText: 'Oil change' }),
  ).toContainText('Not given');
  await expect(main).toContainText('Para-choque');

  // The next visit knows the shop and the service.
  await page.getByRole('link', { name: 'Cars' }).click();
  await page.getByRole('link', { name: 'Log a visit Volkswagen Fox' }).click();
  await page.getByRole('button', { name: 'Oficina do Beto' }).click();
  await expect(page.getByRole('textbox', { name: 'Address' })).toHaveValue(
    'Rua dos Mecânicos, 120',
  );
});

test('the back button of the browser closes a sheet, goes back a step and then asks', async ({
  page,
}) => {
  await startVisit(page);
  await sayWhen(page);
  const goBack = () => page.evaluate(() => history.back());

  await page.getByRole('button', { name: 'Brakes' }).click();
  await page.getByRole('button', { name: 'Brake discs' }).click();
  await goBack();
  await expect(page.getByRole('dialog', { name: 'Brakes' })).toBeVisible();
  await goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await goBack();
  await expect(
    page.getByRole('heading', { name: 'When and where' }),
  ).toBeFocused();
  await expect(page.getByRole('textbox', { name: 'Odometer' })).toHaveValue(
    '88,104',
  );

  await goBack();
  await page
    .getByRole('alertdialog', { name: 'Discard this visit?' })
    .getByRole('button', { name: 'Discard' })
    .click();
  await expect(page).toHaveURL('/cars');
});
