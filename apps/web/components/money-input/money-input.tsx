import type { Currency } from '@retrovia/shared/currencies';
import { useFormatter } from 'next-intl';
import { Input, type ClearProps } from '@/components/ui/input';

type MoneyInputProps = {
  value?: number;
  onChange: (value?: number) => void;
  currency: Currency;
  maxDigits: number;
} & ClearProps;

/** Fills from the cents, the way a card machine does, so nobody types a separator. */
export function MoneyInput({
  value,
  onChange,
  currency,
  maxDigits,
  ...props
}: MoneyInputProps) {
  const format = useFormatter();
  const write = (amount: number) =>
    format.number(amount, { style: 'currency', currency });

  return (
    <Input
      inputMode="numeric"
      autoComplete="off"
      placeholder={write(0)}
      value={value === undefined ? '' : write(value)}
      onChange={({ target }) => {
        const digits = target.value.replace(/\D/g, '').slice(0, maxDigits);
        onChange(
          digits === ''
            ? undefined
            : Number(digits) / 10 ** getPlaces(currency),
        );
      }}
      {...props}
    />
  );
}

/** Two for the real, none for the yen. */
function getPlaces(currency: Currency) {
  const { maximumFractionDigits = 0 } = new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
  }).resolvedOptions();
  return maximumFractionDigits;
}
