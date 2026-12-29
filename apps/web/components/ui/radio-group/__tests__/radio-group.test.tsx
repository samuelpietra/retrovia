import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Field } from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '../radio-group';

function Fuel({ onChange }: { onChange?: (value: string) => void }) {
  return (
    <Field label="Fuel">
      <RadioGroup onValueChange={onChange}>
        <RadioGroupItem value="gasoline">Gasoline</RadioGroupItem>
        <RadioGroupItem value="ethanol">Ethanol</RadioGroupItem>
      </RadioGroup>
    </Field>
  );
}

function checkedNames() {
  return screen
    .getAllByRole('radio')
    .filter((radio) => radio.getAttribute('aria-checked') === 'true')
    .map((radio) => radio.textContent);
}

test('takes its name from the field and starts with nothing picked', () => {
  render(<Fuel />);

  expect(screen.getByRole('radiogroup', { name: 'Fuel' })).toBeDefined();
  expect(checkedNames()).toEqual([]);
});

test('keeps one choice at a time', async () => {
  const onChange = vi.fn();
  render(<Fuel onChange={onChange} />);

  await userEvent.click(screen.getByRole('radio', { name: 'Gasoline' }));
  await userEvent.click(screen.getByRole('radio', { name: 'Ethanol' }));

  expect(checkedNames()).toEqual(['Ethanol']);
  expect(onChange.mock.calls).toEqual([['gasoline'], ['ethanol']]);
});

test('can be changed with the arrow keys', async () => {
  const user = userEvent.setup();
  render(<Fuel />);

  await user.click(screen.getByRole('radio', { name: 'Gasoline' }));
  await user.keyboard('{ArrowRight}');

  expect(document.activeElement?.textContent).toBe('Ethanol');
});
