import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../alert-dialog';

async function openDialog() {
  const user = userEvent.setup();
  const onConfirm = vi.fn();
  render(
    <AlertDialog>
      <AlertDialogTrigger>Sign out</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Sign out of Retrovia?</AlertDialogTitle>
        <AlertDialogDescription>Your records stay safe.</AlertDialogDescription>
        <AlertDialogAction onClick={onConfirm}>Leave</AlertDialogAction>
        <AlertDialogCancel>Stay</AlertDialogCancel>
      </AlertDialogContent>
    </AlertDialog>,
  );
  const trigger = screen.getByRole('button', { name: 'Sign out' });
  await user.click(trigger);
  const dialog = screen.getByRole('alertdialog', {
    name: 'Sign out of Retrovia?',
    description: 'Your records stay safe.',
  });
  return { user, onConfirm, trigger, dialog };
}

test('starts on the way out, and Escape leaves without confirming', async () => {
  const { user, onConfirm, trigger, dialog } = await openDialog();
  expect(document.activeElement?.textContent).toBe('Stay');

  await user.keyboard('{Escape}');

  expect(dialog.isConnected).toBe(false);
  expect(document.activeElement).toBe(trigger);
  expect(onConfirm).not.toHaveBeenCalled();
});

test('a click outside does not close it', async () => {
  const { user, dialog } = await openDialog();

  await user.click(dialog.parentElement!);

  expect(dialog.isConnected).toBe(true);
});

test('confirms once and closes', async () => {
  const { user, onConfirm, dialog } = await openDialog();

  await user.click(screen.getByRole('button', { name: 'Leave' }));

  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(dialog.isConnected).toBe(false);
});
