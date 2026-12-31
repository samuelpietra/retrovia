import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { Field } from '@/components/ui/field';
import { Textarea } from '../textarea';

function Notes() {
  const [text, setText] = useState('');
  return (
    <Field label="Notes">
      <Textarea
        value={text}
        onChange={({ target }) => setText(target.value)}
        onClear={() => setText('')}
        clearLabel="Clear notes"
      />
    </Field>
  );
}

test('takes lines, and clears them without losing the focus', async () => {
  render(<Notes />);
  const notes = screen.getByRole('textbox', { name: 'Notes' });

  await userEvent.type(notes, 'one{Enter}two');
  expect(notes).toHaveProperty('value', 'one\ntwo');
  await userEvent.click(screen.getByRole('button', { name: 'Clear notes' }));

  expect(notes).toHaveProperty('value', '');
  expect(document.activeElement).toBe(notes);
});
