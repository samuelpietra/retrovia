import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '../dialog';

test.each([
  ['Escape', () => userEvent.keyboard('{Escape}')],
  [
    'a click outside',
    () => userEvent.click(screen.getByRole('dialog').parentElement!),
  ],
  [
    'the close button',
    () => userEvent.click(screen.getByRole('button', { name: 'Close' })),
  ],
])('%s closes it and gives the focus back', async (_, close) => {
  render(
    <Dialog>
      <DialogTrigger>Tip</DialogTrigger>
      <DialogContent>
        <DialogTitle>Password tip</DialogTitle>
        <DialogDescription>Avoid short passwords.</DialogDescription>
        <DialogClose>Close</DialogClose>
      </DialogContent>
    </Dialog>,
  );
  const trigger = screen.getByRole('button', { name: 'Tip' });
  await userEvent.click(trigger);
  screen.getByRole('dialog', {
    name: 'Password tip',
    description: 'Avoid short passwords.',
  });

  await close();

  expect(screen.queryByRole('dialog')).toBeNull();
  expect(document.activeElement).toBe(trigger);
});
