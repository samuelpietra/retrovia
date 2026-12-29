import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { NoAnimations } from '../no-animations';

test('turns the animations of the whole page off and on again', async () => {
  render(<NoAnimations />);
  const control = screen.getByRole('switch', { name: 'No animations' });

  await userEvent.click(control);
  expect(document.documentElement.dataset.motion).toBe('off');

  await userEvent.click(control);
  expect(document.documentElement.dataset.motion).not.toBe('off');
});
