import { expect, test } from '@playwright/test';

test('a person fixes the email and the password, and is sent to their inbox', async ({
  page,
}) => {
  await page.goto('/sign-up');
  const email = page.getByRole('textbox', { name: 'Email' });
  const password = page.getByLabel('Password', { exact: true });

  await email.fill('ana@');
  await password.focus();
  await expect(email).toHaveAccessibleDescription(/valid email/);
  await email.fill('ana@example.com');
  await expect(email).toHaveAccessibleDescription('');

  await password.fill('Password@123');
  await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(password).toBeFocused();
  await expect(password).toHaveAccessibleDescription(/one of the most used/);

  await page.getByRole('button', { name: 'Tip' }).click();
  await page.getByRole('button', { name: 'Use this one' }).click();
  await expect(password).toHaveAccessibleDescription(/At least 12/);
  await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(
    page.getByRole('heading', { name: 'Confirm email' }),
  ).toBeFocused();
  await expect(page.getByText('ana@example.com')).toBeVisible();
});
