import { expect, test } from '@playwright/test';

test('a person chooses Portuguese and still sees it after reloading', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByText('The road so far.')).toBeVisible();

  await page.getByRole('radio', { name: 'Português' }).click();
  await expect(page.getByText('A estrada até aqui.')).toBeVisible();

  await page.reload();
  await expect(page.getByText('A estrada até aqui.')).toBeVisible();
});
