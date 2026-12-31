import { expect, test, type Page } from '@playwright/test';
import { enter } from '../enter.ts';

test.use({ viewport: { width: 360, height: 740 } });

/** The widest letter, with no space to break at. */
const fillWith = (length: number) => 'W'.repeat(length);

const getWidth = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth);

test('an account with the longest email and password fits a small phone', async ({
  page,
}) => {
  await page.goto('/sign-up');
  const email = page.getByRole('textbox', { name: 'Email' });
  await email.fill(fillWith(300));
  await page.getByRole('button', { name: 'Show' }).click();
  const password = page.getByRole('textbox', { name: 'Password', exact: true });
  await password.fill(fillWith(200));
  await password.blur();
  await expect(password).toHaveAccessibleDescription(/At most 128/);
  expect(await getWidth(page)).toBe(360);

  // The next screen shows the address.
  const longest = `${fillWith(242)}@example.com`;
  await email.fill(longest);
  await password.fill(fillWith(128));
  await page.getByRole('button', { name: 'Sign up' }).click();
  const address = page.getByText(longest);
  await expect(address).toBeVisible();
  // The road hides what passes its edge, so the page alone wouldn't tell.
  const isCut = () => address.evaluate((it) => it.scrollWidth > it.clientWidth);
  expect(await isCut()).toBe(false);
});

test('a car with the longest names fits a small phone', async ({ page }) => {
  await enter(page);
  for (const name of ['Make', 'Model', 'Version', 'Plate']) {
    const field = page.getByRole('textbox', { name });
    await field.fill(fillWith(Number(await field.getAttribute('maxlength'))));
  }
  await page.getByRole('textbox', { name: 'Year built' }).fill('2017');
  await page.getByRole('textbox', { name: 'Odometer' }).fill('9999999');
  await page.getByRole('radio', { name: 'Flex' }).click();
  expect(await getWidth(page)).toBe(360);

  await page.getByRole('button', { name: 'Save car' }).click();
  await expect(page.getByRole('listitem')).toContainText('9,999,999');
  expect(await getWidth(page)).toBe(360);
});
