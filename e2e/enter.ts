import type { Page } from '@playwright/test';
import { getNewestEmail } from './inbox.ts';
import { signUp } from './sign-up.ts';

/** Someone with a new account, on the form of the first car. */
export async function enter(page: Page) {
  const { link } = await getNewestEmail(await signUp(page), 1);
  await page.goto(link);
  await page.getByRole('link', { name: 'Sign in' }).click();
  await page.waitForURL('/cars/new');
}
