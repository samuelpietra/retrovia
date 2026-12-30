import { expect, test } from '@playwright/test';
import { API_URL } from '../environment.ts';

test('a developer opens the API docs with the security headers on', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });

  const response = await page.goto(`${API_URL}/docs`);
  expect(response?.headers()).toHaveProperty('content-security-policy');

  await page
    .getByRole('button', { name: /\/health/ })
    .first()
    .click();
  await expect(page.getByText('The database answered.')).toBeVisible();
  expect(errors).toEqual([]);
});
