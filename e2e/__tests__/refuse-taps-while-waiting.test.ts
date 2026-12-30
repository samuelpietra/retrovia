import { expect, type Locator, test } from '@playwright/test';

test('nothing on the screen can be tapped until the answer arrives', async ({
  page,
}) => {
  await page.route('**/api/accounts', () => {});
  await page.goto('/sign-up');
  const color = (button: Locator) =>
    button.evaluate((element) => getComputedStyle(element).backgroundColor);
  const signUp = page.getByRole('button', { name: 'Sign up' });
  const grey = await color(signUp);

  await page.getByRole('textbox', { name: 'Email' }).fill('bia@example.com');
  await page
    .getByLabel('Password', { exact: true })
    .fill('yellow-truck-by-the-lake');
  await expect(signUp).toBeEnabled();
  await signUp.click();

  const waiting = page.getByRole('button', { name: 'Signing up' });
  await expect(waiting).toBeDisabled();
  await expect(waiting).toBeFocused();
  await expect(waiting).toHaveCSS('background-color', grey);
  await expect(waiting).toHaveCSS('cursor', 'not-allowed');
  await expect(page.getByRole('button', { name: 'Show' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Tip' })).toBeDisabled();

  // An inert link refuses the focus and the click.
  const exit = page.getByRole('link', { name: 'Sign in' });
  await exit.focus();
  await expect(exit).not.toBeFocused();
  await expect(waiting).toBeFocused();
});
