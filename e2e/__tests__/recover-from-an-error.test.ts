import { expect, test } from '@playwright/test';

test('a person sees what to do when a screen breaks, and opens it again', async ({
  page,
}) => {
  await page.goto('/design');
  await page.getByRole('button', { name: 'Break this screen' }).click();

  await expect(
    page.getByRole('heading', { name: 'Something went wrong' }),
  ).toBeFocused();
  await expect(page.getByText('on purpose')).toBeHidden();

  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: 'Design' })).toBeVisible();
});

test.describe('in Portuguese', () => {
  test.use({ locale: 'pt-BR' });

  test('the page speaks the language of the person', async ({ page }) => {
    await page.goto('/design');
    await page.getByRole('button', { name: 'Break this screen' }).click();

    await expect(
      page.getByRole('heading', { name: 'Algo deu errado' }),
    ).toBeVisible();
    await expect(
      page.getByText('Aguarde alguns minutos e tente novamente'),
    ).toBeVisible();
  });
});
