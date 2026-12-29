import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Button } from '../button';

test('ignores clicks and keeps focus while loading', async () => {
  const user = userEvent.setup();
  const onClick = vi.fn();
  const onSubmit = vi.fn();
  const form = (loading: boolean) => (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <Button type="submit" loading={loading} onClick={onClick}>
        Save
      </Button>
    </form>
  );
  const { rerender } = render(form(false));
  const button = screen.getByRole('button', { name: 'Save' });

  await user.click(button);
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(onSubmit).toHaveBeenCalledTimes(1);

  rerender(form(true));
  await user.click(button);
  await user.keyboard('{Enter}');

  expect(onClick).toHaveBeenCalledTimes(1);
  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(document.activeElement).toBe(button);
  expect(button.getAttribute('aria-disabled')).toBe('true');
});

test('shows the spinner only while loading', () => {
  const { container, rerender } = render(<Button>Save</Button>);
  expect(container.querySelector('svg')).toBeNull();

  rerender(<Button loading>Saving</Button>);
  expect(container.querySelector('svg')).not.toBeNull();
});

test('does not submit a form unless it is told to', () => {
  render(<Button>Cancel</Button>);

  expect(screen.getByRole('button').getAttribute('type')).toBe('button');
});
