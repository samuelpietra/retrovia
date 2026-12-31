import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { expect, test, vi } from 'vitest';
import { Confirm } from '..';

const onConfirm = vi.fn();

const question = (props: { waiting?: boolean; error?: string } = {}) => (
  <Confirm
    title="Leave?"
    stay="Stay"
    action="Leave now"
    onConfirm={onConfirm}
    {...props}
  >
    <button>Leave</button>
  </Confirm>
);

const press = (name: string) =>
  userEvent.click(screen.getByRole('button', { name }));

test('only acts after the second yes, and gives the focus back after a no', async () => {
  render(question());
  await press('Leave');
  screen.getByRole('alertdialog', { name: 'Leave?' });
  expect((await axe.run(document.body)).violations).toEqual([]);

  await press('Stay');
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Leave' }),
  );
  expect(onConfirm).not.toHaveBeenCalled();

  await press('Leave');
  await press('Leave now');
  expect(onConfirm).toHaveBeenCalledOnce();
});

test('stays open while it waits, and then says what went wrong', async () => {
  const { rerender } = render(question());
  await press('Leave');

  rerender(question({ waiting: true }));
  await userEvent.keyboard('{Escape}');
  screen.getByRole('alertdialog');

  rerender(question({ error: 'Try again' }));
  expect(screen.getByRole('alert').textContent).toBe('Try again');
});

test('asks without a button, and gives the focus back to where it was', async () => {
  const onStay = vi.fn();
  const screenWith = (asking: boolean) => (
    <>
      <input aria-label="Name" />
      <Confirm
        asking={asking}
        onStay={onStay}
        title="Leave?"
        stay="Stay"
        action="Leave now"
        onConfirm={onConfirm}
      />
    </>
  );
  const { rerender } = render(screenWith(false));
  const name = screen.getByRole('textbox', { name: 'Name' });
  await userEvent.click(name);

  rerender(screenWith(true));
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Stay' }),
  );
  await press('Stay');
  expect(onStay).toHaveBeenCalledOnce();

  rerender(screenWith(false));
  await vi.waitFor(() => expect(document.activeElement).toBe(name));
});
