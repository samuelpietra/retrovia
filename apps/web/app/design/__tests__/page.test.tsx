import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { expect, test } from 'vitest';
import DesignPage from '../page';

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

  await userEvent.click(screen.getByRole('button', { name: 'Delete record' }));
  expect(screen.getByRole('alertdialog')).toBeDefined();
  expect(await violations()).toEqual([]);
});
