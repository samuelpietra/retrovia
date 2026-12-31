import { expect, test } from '@playwright/test';
import { addCar } from '../add-car.ts';
import { enter } from '../enter.ts';
import { logVisit } from '../log-visit.ts';

test('a visit updates the odometer of the car, and an older one does not', async ({
  page,
}) => {
  await enter(page);
  await addCar(page);
  const car = page.getByRole('main').getByRole('listitem');
  await expect(car).toContainText('80,000');

  await logVisit(page, '2026-03-10', '88104');
  await expect(car).toContainText('88,104');

  await logVisit(page, '2020-03-10', '41000');
  await expect(page.getByRole('status')).toContainText('41,000');
  await expect(car).toContainText('88,104');
});
