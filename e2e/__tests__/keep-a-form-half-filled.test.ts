import { expect, test } from '@playwright/test';
import { enter } from '../enter.ts';

test('reloading a form with something typed asks first', async ({ page }) => {
  await enter(page);
  const make = page.getByRole('textbox', { name: 'Make' });
  const questions: string[] = [];
  page.on('dialog', (dialog) => {
    questions.push(dialog.type());
    void dialog.dismiss();
  });

  await make.fill('Fiat');
  // The person stays, so this reload never ends.
  void page.reload().catch(() => {});
  await expect.poll(() => questions).toEqual(['beforeunload']);
  await expect(make).toHaveValue('Fiat');

  await page.getByRole('button', { name: 'Clear make' }).click();
  await page.reload();
  await expect(make).toBeVisible();
  expect(questions).toHaveLength(1);
});

test('the back button of the browser asks before losing a car', async ({
  page,
}) => {
  await enter(page);
  await page.getByRole('textbox', { name: 'Make' }).fill('Volkswagen');
  await page.getByRole('textbox', { name: 'Model' }).fill('Fox');
  await page.getByRole('textbox', { name: 'Year built' }).fill('2017');
  await page.getByRole('textbox', { name: 'Odometer' }).fill('88104');
  await page.getByRole('radio', { name: 'Flex' }).click();
  await page.getByRole('button', { name: 'Save car' }).click();
  await page.getByRole('link', { name: 'Add car' }).click();

  const make = page.getByRole('textbox', { name: 'Make' });
  await make.fill('Fiat');
  await page.evaluate(() => history.back());
  const question = page.getByRole('alertdialog', { name: 'Discard this car?' });
  await question.getByRole('button', { name: 'Keep editing' }).click();
  await expect(page).toHaveURL('/cars/new');
  await expect(make).toHaveValue('Fiat');
  await expect(make).toBeFocused();

  await page.evaluate(() => history.back());
  await question.getByRole('button', { name: 'Discard' }).click();
  await expect(page).toHaveURL('/cars');
});
