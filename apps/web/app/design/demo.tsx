'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';

const FAKE_REQUEST_MS = 2500;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="pt-10">
      <h2 className="pb-4 text-section font-heavy tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function SavingForm() {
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
        {status === 'saved' && 'Visit saved.'}
      </p>
    </form>
  );
}

function DeleteRecord() {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="quiet-danger">Delete record</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Delete this record?</AlertDialogTitle>
        <AlertDialogDescription>
          The visit of Dec 22 and its invoice will be deleted for good.
        </AlertDialogDescription>
        <div className="mt-6 grid justify-items-center gap-2">
          <AlertDialogAction asChild>
            <Button variant="danger">Delete record</Button>
          </AlertDialogAction>
          <AlertDialogCancel asChild>
            <Button variant="quiet">Keep it</Button>
          </AlertDialogCancel>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function NoAnimations() {
  return (
    <Field label="No animations" layout="inline">
      <Switch
        onCheckedChange={(off) => {
          document.documentElement.dataset.motion = off ? 'off' : '';
        }}
      />
    </Field>
  );
}

export function Demo() {
  return (
    <>
      <Section title="Form">
        <SavingForm />
      </Section>
      <Section title="Field states">
        <div className="grid gap-5">
          <Field label="Odometer" hint="Last record: 88,104 km">
            <Input inputMode="numeric" defaultValue="88,530" />
          </Field>
          <Field
            label="Date"
            error="The date is after today. Enter today or an earlier day."
          >
            <Input defaultValue="Dec 31, 2026" />
          </Field>
          <Field label="Currency" hint="Locked after the first record.">
            <Input disabled defaultValue="Brazilian real" />
          </Field>
        </div>
      </Section>
      <Section title="Buttons">
        <div className="grid justify-items-start gap-3">
          <Button>New record</Button>
          <Button variant="secondary">Repeat last shop</Button>
          <Button variant="quiet">Cancel</Button>
          <Button disabled>Unavailable</Button>
        </div>
      </Section>
      <Section title="Confirmation">
        <DeleteRecord />
      </Section>
      <Section title="Settings">
        <NoAnimations />
      </Section>
    </>
  );
}
