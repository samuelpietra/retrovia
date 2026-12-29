import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, expect, test } from 'vitest';
import DesignPage from './page';

afterEach(cleanup);

async function violations() {
  const results = await axe.run(document.body);
  return results.violations.map(({ id, nodes }) => ({
    id,
    targets: nodes.map((node) => node.target),
  }));
}

test('has no accessibility violation axe can find', async () => {
  render(<DesignPage />);

  expect(await violations()).toEqual([]);
});

test('asks before deleting, and cancel gives the focus back', async () => {
  const user = userEvent.setup();
  render(<DesignPage />);
  const trigger = screen.getByRole('button', { name: 'Delete record' });

  await user.click(trigger);
  const dialog = screen.getByRole('alertdialog', {
    name: 'Delete this record?',
  });
  expect(await violations()).toEqual([]);
  expect(document.activeElement?.textContent).toBe('Keep it');

  await user.keyboard('{Escape}');
  expect(dialog.isConnected).toBe(false);
  expect(document.activeElement).toBe(trigger);
});
