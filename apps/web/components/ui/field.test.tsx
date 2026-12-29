import { useState } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test } from 'vitest';
import { Field } from './field';
import { Input } from './input';
import { RadioGroup, RadioGroupItem } from './radio-group';

afterEach(cleanup);

function describedText(element: HTMLElement) {
  const ids = element.getAttribute('aria-describedby')?.split(' ') ?? [];
  return ids.map((id) => document.getElementById(id)?.textContent);
}

test('names the control and ties the error and the hint to it', () => {
  render(
    <Field label="Odometer" hint="Last record: 88,104 km" error="Too low.">
      <Input />
    </Field>,
  );
  const input = screen.getByRole('textbox', { name: 'Odometer' });

  expect(describedText(input)).toEqual(['Too low.', 'Last record: 88,104 km']);
  expect(input.getAttribute('aria-invalid')).toBe('true');
});

test('names a group of choices', () => {
  render(
    <Field label="Fuel">
      <RadioGroup>
        <RadioGroupItem value="ethanol">Ethanol</RadioGroupItem>
      </RadioGroup>
    </Field>,
  );

  expect(screen.getByRole('radiogroup', { name: 'Fuel' })).toBeDefined();
  expect(screen.getByRole('radio', { name: 'Ethanol' })).toBeDefined();
});

test('clears the text and goes back to the input', async () => {
  function Shop() {
    const [shop, setShop] = useState('Southside');
    return (
      <Field label="Shop">
        <Input
          value={shop}
          onChange={(event) => setShop(event.target.value)}
          onClear={() => setShop('')}
          clearLabel="Clear shop"
        />
      </Field>
    );
  }
  render(<Shop />);
  await userEvent.click(screen.getByRole('button', { name: 'Clear shop' }));
  const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Shop' });

  expect(input.value).toBe('');
  expect(document.activeElement).toBe(input);
});
