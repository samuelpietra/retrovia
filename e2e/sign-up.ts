import { randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';

export const PASSWORD = 'yellow-truck-by-the-lake';

export async function signUp(
  page: Page,
  email = `bia-${randomUUID()}@example.com`,
) {
  await page.goto('/sign-up');
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill(PASSWORD);
  await page.locator('button[type=submit]').click();
  await expect(page.getByText(email)).toBeVisible();
  return email;
}
