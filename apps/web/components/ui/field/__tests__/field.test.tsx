import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { Input } from '@/components/ui/input';
import { Field } from '../field';

function describedText(element: HTMLElement) {
  const ids = element.getAttribute('aria-describedby')?.split(' ') ?? [];
  return ids.map((id) => document.getElementById(id)?.textContent);
}

test('names the control, and a click on the label focuses it', async () => {
  render(
    <Field label="Address" note="optional">
      <Input />
    </Field>,
  );
  await userEvent.click(screen.getByText('Address'));

  expect(document.activeElement).toBe(
    screen.getByRole('textbox', { name: 'Address optional' }),
  );
});

test('ties the error and the hint to the control', () => {
  render(
    <Field label="Odometer" hint="Last record: 88,104 km" error="Too low.">
      <Input />
    </Field>,
  );
  const input = screen.getByRole('textbox', { name: 'Odometer' });

  expect(describedText(input)).toEqual(['Too low.', 'Last record: 88,104 km']);
  expect(input.getAttribute('aria-invalid')).toBe('true');
});

test('leaves a control without error or hint undescribed', () => {
  render(
    <Field label="Odometer">
      <Input />
    </Field>,
  );
  const input = screen.getByRole('textbox', { name: 'Odometer' });

  expect(input.hasAttribute('aria-describedby')).toBe(false);
  expect(input.hasAttribute('aria-invalid')).toBe(false);
});
