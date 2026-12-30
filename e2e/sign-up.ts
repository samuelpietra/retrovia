import { randomBytes, randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';

export const PASSWORD = 'yellow-truck-by-the-lake';

function randomAddress() {
  return `10.${Array.from(randomBytes(3)).join('.')}`;
}

export async function signUp(
  page: Page,
  email = `bia-${randomUUID()}@example.com`,
) {
  // Each one comes from another address, as in real life, so the limit isn't reached.
  await page.setExtraHTTPHeaders({ 'X-Forwarded-For': randomAddress() });
  await page.goto('/sign-up');
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill(PASSWORD);
  await page.locator('button[type=submit]').click();
  await expect(page.getByText(email)).toBeVisible();
  return email;
}
