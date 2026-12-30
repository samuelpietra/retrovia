import { expect, test } from '@playwright/test';
import { WEB_URL } from '../environment.ts';
import { getNewestEmail } from '../inbox.ts';
import { signUp } from '../sign-up.ts';

test('a person activates the account with the link in the email', async ({
  page,
}) => {
  const { link } = await getNewestEmail(await signUp(page), 1);

  for (const visit of ['first', 'second']) {
    await test.step(`the ${visit} time`, async () => {
      await page.goto(link);
      await expect(
        page.getByRole('heading', { name: 'Email confirmed' }),
      ).toBeFocused();
      await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
    });
  }
});

test('the token of the link stays out of the address and of the history', async ({
  page,
}) => {
  const { link } = await getNewestEmail(await signUp(page), 1);
  const addresses = new Set<string>();
  page.on('framenavigated', (frame) => addresses.add(frame.url()));
  const confirmed = page.getByRole('heading', { name: 'Email confirmed' });

  await page.goto(link);
  await expect(confirmed).toBeVisible();
  await page.reload();
  await expect(confirmed).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL('/sign-up');
  await page.goForward();
  await expect(confirmed).toBeVisible();

  expect([...addresses]).toEqual([
    `${WEB_URL}/confirm-email`,
    `${WEB_URL}/sign-up`,
  ]);
});

test('a person with an old link asks for another', async ({ page }) => {
  const email = await signUp(page);
  const old = await getNewestEmail(email, 1);
  await signUp(page, email);
  await getNewestEmail(email, 2);

  await page.goto(old.link);
  await expect(
    page.getByRole('heading', { name: 'Link expired' }),
  ).toBeFocused();
  const send = page.getByRole('button', { name: 'Send another link' });
  await send.click();
  await expect(page.getByText('Email sent. Open the new link.')).toBeVisible();
  await expect(send).toBeDisabled();

  await page.goto((await getNewestEmail(email, 3)).link);
  await expect(
    page.getByRole('heading', { name: 'Email confirmed' }),
  ).toBeVisible();
});

test('the road stays still until the answer arrives', async ({ page }) => {
  const { link } = await getNewestEmail(await signUp(page), 1);
  let answer = () => {};
  await page.route('**/api/accounts/confirmation', async (route) => {
    await new Promise<void>((resolve) => (answer = resolve));
    await route.continue();
  });
  const moving = () =>
    page.evaluate(() =>
      document
        .getAnimations()
        .map((animation) => (animation as CSSAnimation).animationName),
    );

  await page.goto(link);
  await expect(page.getByText('Confirming')).toBeVisible();
  expect(await moving()).toEqual(['spin']);

  answer();
  await expect.poll(moving).toContain('drive');
});

test('the email comes in the language of the screen', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('radio', { name: 'Português' }).click();
  await expect(page.getByText('A estrada até aqui.')).toBeVisible();

  const { Subject, link } = await getNewestEmail(await signUp(page), 1);
  expect(Subject).toBe('Confirme seu e-mail');
  await page.goto(link);
  await expect(
    page.getByRole('heading', { name: 'E-mail confirmado' }),
  ).toBeVisible();
});
