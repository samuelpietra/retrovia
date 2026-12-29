import { expect, test } from '@playwright/test';

test('a person fixes a refused password and is sent to their inbox', async ({
  page,
}) => {
  await page.goto('/sign-up');
  await page.getByRole('textbox', { name: 'Email' }).fill('ana@example.com');
  const password = page.getByLabel('Password', { exact: true });

  await password.fill('Password@123');
  await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(password).toBeFocused();
  await expect(password).toHaveAccessibleDescription(/one of the most used/);

  await password.fill('green fox in the garage');
  await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(
    page.getByRole('heading', { name: 'Check your email' }),
  ).toBeFocused();
  await expect(page.getByText('ana@example.com')).toBeVisible();
});
