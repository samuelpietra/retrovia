import { expect, test } from '@playwright/test';

test('the road stays still until the account is created', async ({ page }) => {
  let answer = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route('**/api/accounts', async (route) => {
    await held;
    await route.continue();
  });
  const moves = () =>
    page.evaluate(() =>
      document
        .getAnimations()
        .filter((animation) => animation instanceof CSSAnimation)
        .map(({ animationName }) => animationName),
    );

  await page.goto('/sign-up');
  await page.getByRole('textbox', { name: 'Email' }).fill('bia@example.com');
  await page
    .getByLabel('Password', { exact: true })
    .fill('yellow-truck-by-the-lake');
  await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(page.getByRole('button', { name: 'Signing up' })).toBeVisible();
  expect(await moves()).toEqual(['spin']);

  answer();
  await expect.poll(moves).toContain('drive');
});
