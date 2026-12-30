'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

const FAKE_REQUEST_MS = 2500;

export function SavingForm() {
  const [shop, setShop] = useState('Southside Garage');
  const [error, setError] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const saving = status === 'saving';

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!shop.trim()) {
      setError('Enter the name of the shop.');
      event.currentTarget.querySelector('input')?.focus();
      return;
    }
    setStatus('saving');
    setTimeout(() => setStatus('saved'), FAKE_REQUEST_MS);
  }

  function changeShop(value: string) {
    setShop(value);
    setError('');
    setStatus('idle');
  }

  return (
    <form onSubmit={save} noValidate>
      <fieldset disabled={saving} className="grid gap-5">
        <Field label="Shop" error={error}>
          <Input
            value={shop}
            onChange={(event) => changeShop(event.target.value)}
            onClear={() => changeShop('')}
            clearLabel="Clear shop"
          />
        </Field>
        <Field label="Address" note="optional">
          <Input />
        </Field>
        <Field label="Fuel">
          <RadioGroup defaultValue="gasoline">
            <RadioGroupItem value="gasoline">Gasoline</RadioGroupItem>
            <RadioGroupItem value="ethanol">Ethanol</RadioGroupItem>
          </RadioGroup>
        </Field>
      </fieldset>
      <Button type="submit" loading={saving} className="mt-6">
        {saving ? 'Saving' : 'Save visit'}
      </Button>
      <p role="status" className="min-h-touch pt-3 text-muted">
        {status === 'saved' ? 'Visit saved.' : null}
      </p>
    </form>
  );
}
