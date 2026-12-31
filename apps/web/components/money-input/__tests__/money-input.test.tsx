import { useState } from 'react';
import type { Currency } from '@retrovia/shared/currencies';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { renderWithIntl } from '@/test/render-with-intl';
import { MoneyInput } from '../money-input';

function Cost({ currency }: { currency: Currency }) {
  const [value, setValue] = useState<number>();
  return (
    <>
      <MoneyInput
        aria-label="Cost"
        currency={currency}
        maxDigits={9}
        value={value}
        onChange={setValue}
      />
      <output>{String(value)}</output>
    </>
  );
}

const read = () => {
  const { value } = screen.getByRole<HTMLInputElement>('textbox');
  return [
    value.replaceAll('\u00a0', ' '),
    screen.getByRole('status').textContent,
  ];
};

test('fills from the cents, in the currency of the car', async () => {
  await renderWithIntl(<Cost currency="BRL" />, 'pt-BR');
  const input = screen.getByRole('textbox');

  await userEvent.type(input, '23669');
  expect(read()).toEqual(['R$ 236,69', '236.69']);
  await userEvent.type(input, '{Backspace}');
  expect(read()).toEqual(['R$ 23,66', '23.66']);
  await userEvent.type(input, '12345678');
  expect(read()).toEqual(['R$ 2.366.123,45', '2366123.45']);
});

test('empty is unknown, and not zero', async () => {
  await renderWithIntl(<Cost currency="BRL" />);
  const input = screen.getByRole('textbox');
  await userEvent.type(input, '0');
  expect(read()).toEqual(['R$0.00', '0']);
  await userEvent.clear(input);
  expect(read()).toEqual(['', 'undefined']);
});

test('a currency without cents has none', async () => {
  await renderWithIntl(<Cost currency="JPY" />);
  await userEvent.type(screen.getByRole('textbox'), '5000');
  expect(read()).toEqual(['¥5,000', '5000']);
});
