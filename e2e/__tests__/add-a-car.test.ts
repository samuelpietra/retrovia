import { expect, test } from '@playwright/test';
import { getNewestEmail } from '../inbox.ts';
import { signUp } from '../sign-up.ts';

// A browser in American English, in a country that drives in kilometers.
test.use({ timezoneId: 'America/Sao_Paulo' });

test('a person adds the first car and sees it in the list', async ({
  page,
}) => {
  const { link } = await getNewestEmail(await signUp(page), 1);
  await page.goto(link);
  await page.getByRole('link', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'New car' })).toBeVisible();

  await page.getByRole('textbox', { name: 'Make' }).fill('Volkswagen');
  await page.getByRole('textbox', { name: 'Model' }).fill('Fox');
  await page.getByRole('textbox', { name: 'Year built' }).fill('2017');
  await page.getByRole('radio', { name: '2018' }).click();
  await page.getByRole('textbox', { name: 'Plate' }).fill('rtv1a23');
  await page.getByRole('textbox', { name: 'Odometer' }).fill('88104');
  await page.getByRole('radio', { name: 'Flex' }).click();
  await page.getByRole('button', { name: 'Save car' }).click();

  await expect(page).toHaveURL('/cars');
  const car = page.getByRole('listitem');
  await expect(car).toContainText('Volkswagen Fox');
  await expect(car).toContainText('2017/18');
  await expect(car).toContainText('RTV1A23');
  await expect(car).toContainText('88,104 km');

  // Now there is a list to land on.
  await page.goto('/');
  await expect(page).toHaveURL('/cars');
  await expect(car).toHaveCount(1);
});
