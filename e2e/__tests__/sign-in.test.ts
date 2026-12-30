import { expect, type Page, test } from '@playwright/test';
import { getNewestEmail } from '../inbox.ts';
import { PASSWORD, signUp } from '../sign-up.ts';

async function fillAndSend(page: Page, email: string, password: string) {
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

test('a person signs in, stays signed in and signs out', async ({
  page,
  browser,
}) => {
  const email = await signUp(page);
  const { link } = await getNewestEmail(email, 1);
  const elsewhere = await browser.newPage();
  await elsewhere.goto(link);
  await elsewhere.getByRole('link', { name: 'Sign in' }).click();
  await expect(elsewhere).toHaveURL('/sign-in');

  await fillAndSend(elsewhere, email, 'not-the-password');
  await expect(elsewhere.getByText('Wrong email or password')).toBeVisible();
  const password = elsewhere.getByLabel('Password', { exact: true });
  await expect(password).toBeFocused();

  await fillAndSend(elsewhere, email, PASSWORD);
  await expect(elsewhere).toHaveURL('/');
  const signOut = elsewhere.getByRole('button', { name: 'Sign out' });
  await elsewhere.reload();
  await expect(signOut).toBeVisible();
  await elsewhere.goto('/sign-in');
  await expect(elsewhere).toHaveURL('/');

  await signOut.click();
  await expect(elsewhere).toHaveURL('/sign-in');
  await elsewhere.goto('/');
  await expect(elsewhere.getByText('The road so far.')).toBeVisible();
  await expect(signOut).toBeHidden();
  await elsewhere.close();
});

test('an account waiting for the email gets another link', async ({ page }) => {
  const email = await signUp(page);
  await getNewestEmail(email, 1);
  await page.goto('/sign-in');
  await fillAndSend(page, email, PASSWORD);

  await expect(
    page.getByRole('heading', { name: 'Confirm email' }),
  ).toBeFocused();
  await expect(page.getByText(email)).toBeVisible();
  await page.getByRole('button', { name: 'Send another link' }).click();
  await expect(page.getByText('Link sent')).toBeVisible();
  await getNewestEmail(email, 2);

  await page.getByRole('button', { name: 'Use another account' }).click();
  await expect(page.getByRole('textbox', { name: 'Email' })).toBeFocused();
});

test('the blue sign drives to the other screen with the email', async ({
  page,
}) => {
  await page.goto('/sign-in');
  const email = page.getByRole('textbox', { name: 'Email' });
  const password = page.getByLabel('Password', { exact: true });
  const moving = () =>
    page.evaluate(() =>
      document
        .getAnimations()
        .map((animation) => (animation as CSSAnimation).animationName),
    );
  await email.fill('ana@example.com');
  await password.fill('a-secret');

  await page.getByRole('link', { name: 'Sign up' }).click();
  await expect.poll(moving).toContain('drive');
  await expect(page).toHaveURL('/sign-up');
  await expect(page.getByRole('heading', { name: 'Sign up' })).toBeFocused();
  await expect(email).toHaveValue('ana@example.com');
  await expect(password).toHaveValue('');

  await page.getByRole('link', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/sign-in');
  await expect(email).toHaveValue('ana@example.com');
});
