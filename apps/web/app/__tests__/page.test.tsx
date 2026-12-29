import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import HomePage from '../page';

test('introduces the product by name and tagline', () => {
  render(<HomePage />);

  expect(screen.getByRole('heading', { name: 'Retrovia' })).toBeDefined();
  expect(screen.getByText('The road so far.')).toBeDefined();
});
