import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import type { AccountFormState } from './use-account-form';

type AccountFormProps = {
  form: AccountFormState;
  saving: boolean;
  submitText: string;
  savingText: string;
  /** What is wrong with the whole form. The error of a field goes first. */
  error?: string;
  children: ReactNode;
};

export function AccountForm({
  form,
  saving,
  submitText,
  savingText,
  error,
  children,
}: AccountFormProps) {
  const wrongField = form.errorOf('email') ?? form.errorOf('password');

  return (
    // Posting keeps the password out of the address if the page's script never loads.
    <form method="post" onSubmit={form.submit} noValidate>
      <fieldset disabled={saving} className="grid gap-4">
        {children}
      </fieldset>
      <Button
        type="submit"
        variant="highlight"
        loading={saving}
        className="mt-6"
        disabled={!form.isValid && !saving}
      >
        {saving ? savingText : submitText}
      </Button>
      <div role="alert" className="pt-3 text-small font-semibold">
        {error && !form.refusedField && !wrongField ? (
          <p className="text-balance text-danger">{error}</p>
        ) : null}
      </div>
    </form>
  );
}
