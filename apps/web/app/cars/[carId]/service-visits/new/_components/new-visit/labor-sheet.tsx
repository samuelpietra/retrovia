import { useRef, useState } from 'react';
import type { Currency } from '@retrovia/shared/currencies';
import { useTranslations } from 'next-intl';
import { MoneyInput } from '@/components/money-input';
import { Button } from '@/components/ui/button';
import { DialogClose } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { MONEY_DIGITS } from './item-sheet';

type LaborSheetProps = {
  cost?: number;
  currency: Currency;
  onSave: (cost: number) => void;
};

/** One amount for the visit, because many invoices charge the labor only once. */
export function LaborSheet({
  cost: before,
  currency,
  onSave,
}: LaborSheetProps) {
  const t = useTranslations('newVisit');
  const form = useRef<HTMLFormElement>(null);
  const [cost, setCost] = useState(before);
  const [isWrong, setIsWrong] = useState(false);

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (cost) return onSave(cost);
        setIsWrong(true);
        form.current?.querySelector('input')?.focus();
      }}
    >
      <Field
        className="pt-5"
        label={t('item.cost')}
        error={isWrong ? t('item.errors.cost') : null}
      >
        <MoneyInput
          data-starts-focused
          currency={currency}
          maxDigits={MONEY_DIGITS}
          value={cost}
          onChange={(cost) => {
            setCost(cost);
            setIsWrong(false);
          }}
          onClear={() => setCost(undefined)}
          clearLabel={t('item.clearCost')}
        />
      </Field>
      <div className="mt-6 grid gap-3">
        <Button type="submit">
          {t(before === undefined ? 'item.add' : 'item.save')}
        </Button>
        <DialogClose asChild>
          <Button variant="outline">{t('cancel')}</Button>
        </DialogClose>
      </div>
    </form>
  );
}
