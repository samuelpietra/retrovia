import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { Field } from '@/components/ui/field';
import { PasswordInput } from '../password-input';

test('shows and hides what was typed', async () => {
  render(
    <Field label="Password">
      <PasswordInput showLabel="Show" hideLabel="Hide" />
    </Field>,
  );
  const input = screen.getByLabelText<HTMLInputElement>('Password');
  await userEvent.type(input, 'green fox');
  expect(input.type).toBe('password');

  await userEvent.click(screen.getByRole('button', { name: 'Show' }));
  expect(input.type).toBe('text');
  expect(input.value).toBe('green fox');

  await userEvent.click(screen.getByRole('button', { name: 'Hide' }));
  expect(input.type).toBe('password');
});

test('hides the password again when the form is sent', async () => {
  render(
    <form aria-label="Account" onSubmit={(event) => event.preventDefault()}>
      <PasswordInput aria-label="Password" showLabel="Show" hideLabel="Hide" />
    </form>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Show' }));

  fireEvent.submit(screen.getByRole('form', { name: 'Account' }));

  expect(screen.getByLabelText<HTMLInputElement>('Password').type).toBe(
    'password',
  );
});
