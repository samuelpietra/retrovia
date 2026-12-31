import { expect, test } from 'vitest';
import { renderWithIntl } from '@/test/render-with-intl';
import { Count } from '../count';

test.each([
  [44, ''],
  [45, '45/60'],
  [60, '60/60'],
])('with %i of 60, says "%s"', async (length, text) => {
  const { container } = await renderWithIntl(
    <Count text={'a'.repeat(length)} max={60} />,
  );
  expect(container.textContent).toBe(text);
});
