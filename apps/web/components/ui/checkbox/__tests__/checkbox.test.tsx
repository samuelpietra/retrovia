import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Field } from '@/components/ui/field';
import { Checkbox, CheckboxGroup } from '../checkbox';

test('a group has the name and the error of its field, and each box answers', async () => {
  const onLeft = vi.fn();
  render(
    <Field label="Where?" error="Choose where">
      <CheckboxGroup>
        <Checkbox checked={false} onCheckedChange={onLeft}>
          Left
        </Checkbox>
        <Checkbox checked onCheckedChange={() => {}}>
          Right
        </Checkbox>
      </CheckboxGroup>
    </Field>,
  );

  const group = screen.getByRole('group', { name: 'Where?' });
  expect(group.getAttribute('aria-invalid')).toBe('true');
  expect(screen.getByRole('checkbox', { name: 'Right' })).toHaveProperty(
    'checked',
    true,
  );
  await userEvent.click(screen.getByText('Left'));
  await userEvent.keyboard(' ');
  expect(onLeft.mock.calls).toEqual([[true], [true]]);
});
