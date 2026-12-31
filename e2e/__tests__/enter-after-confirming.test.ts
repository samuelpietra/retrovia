import { expect, test } from '@playwright/test';
import { getNewestEmail } from '../inbox.ts';
import { signUp } from '../sign-up.ts';

test('the browser that signed up enters with the button', async ({ page }) => {
  const { link } = await getNewestEmail(await signUp(page), 1);
  await page.goto(link);
  await page.getByRole('link', { name: 'Sign in' }).click();

  await expect(page).toHaveURL('/cars/new');
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
});
