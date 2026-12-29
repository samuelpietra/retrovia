import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { Input } from '../input';

test('clears the text and goes back to the input', async () => {
  function Shop() {
    const [shop, setShop] = useState('Southside');
    return (
      <Input
        aria-label="Shop"
        value={shop}
        onChange={(event) => setShop(event.target.value)}
        onClear={() => setShop('')}
        clearLabel="Clear shop"
      />
    );
  }
  render(<Shop />);
  await userEvent.click(screen.getByRole('button', { name: 'Clear shop' }));
  const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Shop' });

  expect(input.value).toBe('');
  expect(document.activeElement).toBe(input);
});

test('has no clear button unless one is asked for', () => {
  render(<Input aria-label="Shop" defaultValue="Southside" />);

  expect(screen.queryByRole('button')).toBeNull();
});
