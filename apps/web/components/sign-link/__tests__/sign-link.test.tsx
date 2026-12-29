import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { SignLink } from '../sign-link';

test('shows the arrow only on the way back', () => {
  render(
    <>
      <SignLink back href="/history">
        History
      </SignLink>
      <SignLink href="/edit">Edit</SignLink>
    </>,
  );
  const back = screen.getByRole('link', { name: 'History' });
  const edit = screen.getByRole('link', { name: 'Edit' });

  expect(back.getAttribute('href')).toBe('/history');
  expect(back.querySelector('svg')).not.toBeNull();
  expect(edit.querySelector('svg')).toBeNull();
});
