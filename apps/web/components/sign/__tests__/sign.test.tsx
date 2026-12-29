import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Sign } from '../sign';

test('is the banner of the page and holds its main heading', () => {
  render(<Sign kind="car" title="Volkswagen Fox" subtitle="2017/18" />);

  expect(screen.getByRole('banner').textContent).toBe('Volkswagen Fox2017/18');
  expect(
    screen.getByRole('heading', { level: 1, name: 'Volkswagen Fox' }),
  ).toBeDefined();
});

test('puts the way back before the action', () => {
  render(
    <Sign
      kind="record"
      title="Service"
      start={<a href="/history">History</a>}
      end={<a href="/edit">Edit</a>}
    />,
  );

  const links = screen.getAllByRole('link').map((link) => link.textContent);
  expect(links).toEqual(['History', 'Edit']);
});
