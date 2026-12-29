import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { SavingForm } from '../saving-form';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const shop = () =>
  screen.getByRole<HTMLInputElement>('textbox', { name: 'Shop' });

test('locks the fields while saving and says when it is done', () => {
  render(<SavingForm />);

  fireEvent.click(screen.getByRole('button', { name: 'Save visit' }));
  expect(shop().matches(':disabled')).toBe(true);
  expect(screen.getByRole('button', { name: 'Saving' })).toBeDefined();
  expect(screen.getByRole('status').textContent).toBe('');

  act(() => {
    vi.runAllTimers();
  });
  expect(shop().matches(':disabled')).toBe(false);
  expect(screen.getByRole('status').textContent).toBe('Visit saved.');
});

test('a missing shop shows the error, takes the focus and saves nothing', () => {
  render(<SavingForm />);

  fireEvent.change(shop(), { target: { value: ' ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save visit' }));

  expect(screen.getByText('Enter the name of the shop.')).toBeDefined();
  expect(document.activeElement).toBe(shop());
  expect(screen.queryByRole('button', { name: 'Saving' })).toBeNull();
});
