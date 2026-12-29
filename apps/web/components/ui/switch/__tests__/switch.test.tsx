import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Field } from '@/components/ui/field';
import { Switch } from '../switch';

test('turns on and off with the mouse, the label and the keyboard', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(
    <Field label="Reminder emails" layout="inline">
      <Switch onCheckedChange={onChange} />
    </Field>,
  );
  const control = screen.getByRole('switch', { name: 'Reminder emails' });
  expect(control.getAttribute('aria-checked')).toBe('false');

  await user.click(control);
  await user.click(screen.getByText('Reminder emails'));
  control.focus();
  await user.keyboard(' ');

  expect(onChange.mock.calls).toEqual([[true], [false], [true]]);
  expect(control.getAttribute('aria-checked')).toBe('true');
});
