import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Alert } from '../alert';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function pass(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

test('goes away after its time, but waits for whoever is pointing at it', () => {
  const onEnd = vi.fn();
  render(
    <Alert
      kind="good"
      text="Saved"
      href="/record"
      timeout={{ ms: 5000, onEnd }}
    />,
  );
  const link = screen.getByRole('link', { name: 'Saved' });

  pass(4000);
  fireEvent.pointerEnter(link.parentElement!);
  pass(60_000);
  expect(onEnd).not.toHaveBeenCalled();
  fireEvent.pointerLeave(link.parentElement!);
  pass(999);
  expect(onEnd).not.toHaveBeenCalled();
  pass(1);
  expect(onEnd).toHaveBeenCalledOnce();
});

test('stays without a time, and leads nowhere without an address', () => {
  const { container } = render(<Alert kind="warning" text="Look here" />);
  pass(60_000);

  screen.getByText('Look here');
  expect(screen.queryByRole('link')).toBeNull();
  // The bar is the time running out.
  expect(container.querySelector('.animate-run-out')).toBeNull();
});
