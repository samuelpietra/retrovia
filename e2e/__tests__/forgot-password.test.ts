import { expect, type Page, test } from '@playwright/test';
import { WEB_URL } from '../environment.ts';
import { getNewestEmail } from '../inbox.ts';
import { PASSWORD, signUp } from '../sign-up.ts';

const NEW_PASSWORD = 'green-fox-in-the-garage';

const heading = (page: Page, name: string) =>
  page.getByRole('heading', { name });
const passwordField = (page: Page) =>
  page.getByLabel('Password', { exact: true });

async function createActiveAccount(page: Page) {
  const email = await signUp(page);
  await page.goto((await getNewestEmail(email, 1)).link);
  await expect(heading(page, 'Email confirmed')).toBeVisible();
  // Confirming signed this browser in, and who forgot the password is out.
  await page.context().clearCookies();
  return email;
}

async function askForLink(page: Page, email: string) {
  await page.goto('/forgot-password');
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByRole('button', { name: 'Send link' }).click();
  await expect(heading(page, 'Check your email')).toBeFocused();
}

async function choosePassword(page: Page, password: string) {
  await passwordField(page).fill(password);
  await page.getByRole('button', { name: 'Change password' }).click();
}

async function signIn(page: Page, password: string) {
  await passwordField(page).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

test('a person who forgot the password chooses another', async ({ page }) => {
  const email = await createActiveAccount(page);

  await page.goto('/sign-in');
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByRole('link', { name: 'Forgot password' }).click();
  await expect(heading(page, 'Forgot password')).toBeFocused();
  await page.getByRole('button', { name: 'Send link' }).click();
  await expect(heading(page, 'Check your email')).toBeFocused();
  await expect(page.getByText(email)).toBeVisible();

  await page.goto((await getNewestEmail(email, 2)).link);
  await choosePassword(page, NEW_PASSWORD);
  await expect(heading(page, 'Password changed')).toBeFocused();
  const warning = await getNewestEmail(email, 3);
  expect(warning.Subject).toBe('Your password was changed');
  expect(warning.link).toBe(`${WEB_URL}/forgot-password`);

  await page.getByRole('link', { name: 'Sign in' }).click();
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await signIn(page, PASSWORD);
  await expect(page.getByText('Wrong email or password')).toBeVisible();
  await signIn(page, NEW_PASSWORD);
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
});

test('an email without an account gets the same answer', async ({ page }) => {
  await askForLink(page, 'nobody@example.com');

  await expect(page.getByText('If the account exists')).toBeVisible();
});

test('a used link offers another', async ({ page }) => {
  const email = await createActiveAccount(page);
  await askForLink(page, email);
  const { link } = await getNewestEmail(email, 2);
  await page.goto(link);
  await choosePassword(page, NEW_PASSWORD);
  await expect(heading(page, 'Password changed')).toBeVisible();

  await page.goto(link);
  await choosePassword(page, 'another-long-password');
  await expect(heading(page, 'Link expired')).toBeFocused();
  await page.getByRole('link', { name: 'Ask for another link' }).click();
  await expect(heading(page, 'Forgot password')).toBeVisible();
});

test('with two links open, each one changes only its own account', async ({
  page,
  context,
}) => {
  const [first, second] = [
    await createActiveAccount(page),
    await createActiveAccount(page),
  ];
  const addresses: string[] = [];
  page.on('framenavigated', (frame) => addresses.push(frame.url()));
  await askForLink(page, first);
  await askForLink(page, second);
  const { link } = await getNewestEmail(first, 2);
  await page.goto(link);
  const otherTab = await context.newPage();
  await otherTab.goto((await getNewestEmail(second, 2)).link);
  await expect(passwordField(otherTab)).toBeVisible();

  await page.reload();
  await choosePassword(page, NEW_PASSWORD);
  await expect(heading(page, 'Password changed')).toBeVisible();

  expect((await getNewestEmail(first, 3)).Subject).toBe(
    'Your password was changed',
  );
  await getNewestEmail(second, 2);
  expect(addresses.join()).not.toContain('token');
  await otherTab.close();
});
