import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { Field } from '@/components/ui/field';
import { PasswordInput } from '../password-input';

function Example() {
  const [visible, setVisible] = useState(false);
  return (
    <Field label="Password">
      <PasswordInput
        visible={visible}
        onVisibleChange={setVisible}
        showLabel="Show"
        hideLabel="Hide"
      />
    </Field>
  );
}

test('shows and hides what was typed', async () => {
  render(<Example />);
  const input = screen.getByLabelText<HTMLInputElement>('Password');
  await userEvent.type(input, 'green-fox');
  expect(input.type).toBe('password');

  await userEvent.click(screen.getByRole('button', { name: 'Show' }));
  expect(input.type).toBe('text');
  expect(input.value).toBe('green-fox');

  await userEvent.click(screen.getByRole('button', { name: 'Hide' }));
  expect(input.type).toBe('password');
});
