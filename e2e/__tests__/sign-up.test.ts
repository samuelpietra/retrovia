import { expect, test } from '@playwright/test';

test('a person fixes the email and the password, and is sent to their inbox', async ({
  page,
}) => {
  await page.goto('/sign-up');
  const email = page.getByRole('textbox', { name: 'Email' });
  const password = page.getByLabel('Password', { exact: true });

  const signUp = page.getByRole('button', { name: 'Sign up' });
  await expect(signUp).toBeDisabled();

  await email.fill('ana@');
  await password.focus();
  await expect(email).toHaveAccessibleDescription(/Invalid email/);
  await email.fill('ana@example.com');
  await expect(email).toHaveAccessibleDescription('');

  await password.fill('Password@123');
  await signUp.click();
  await expect(password).toBeFocused();
  await expect(password).toHaveAccessibleDescription(/too common/);

  await page.getByRole('button', { name: 'Tip' }).click();
  await page.getByRole('button', { name: 'Use this one' }).click();
  await expect(password).toHaveAccessibleDescription(/At least 12/);
  await signUp.click();
  await expect(
    page.getByRole('heading', { name: 'Confirm email' }),
  ).toBeFocused();
  await expect(page.getByText('ana@example.com')).toBeVisible();

  // The road stays still when the window changes size.
  const moving = () => page.evaluate(() => document.getAnimations().length);
  await expect.poll(moving).toBe(0);
  await page.setViewportSize({ width: 600, height: 800 });
  expect(await moving()).toBe(0);
});
