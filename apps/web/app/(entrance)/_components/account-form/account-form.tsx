import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import type { useAccountForm } from './use-account-form';

type AccountFormProps = {
  form: ReturnType<typeof useAccountForm>;
  defaultEmail: string;
  /** For someone who came back to fix it. */
  focusEmail?: boolean;
  newPassword?: boolean;
  passwordHint?: string;
  passwordAside?: ReactNode;
  saving: boolean;
  submitText: string;
  savingText: string;
  /** What is wrong with the whole form. The error of a field goes first. */
  error?: string;
};

export function AccountForm({
  form,
  defaultEmail,
  focusEmail,
  newPassword,
  passwordHint,
  passwordAside,
  saving,
  submitText,
  savingText,
  error,
}: AccountFormProps) {
  const t = useTranslations('accountForm');
  const { register, errorOf, checkOnLeave } = form;
  const wrongField = errorOf('email') ?? errorOf('password');

  return (
    // Posting keeps the password out of the address if the page's script never loads.
    <form method="post" onSubmit={form.submit} noValidate>
      <fieldset disabled={saving} className="grid gap-4">
        <div onBlur={checkOnLeave('email')}>
          <Field label={t('email')} error={errorOf('email')}>
            <Input
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus={focusEmail}
              defaultValue={defaultEmail}
              onClear={() => form.clear('email')}
              clearLabel={t('clearEmail')}
              placeholder={t('emailPlaceholder')}
              {...register('email')}
            />
          </Field>
        </div>
        <div onBlur={checkOnLeave('password')}>
          <Field
            label={t('password')}
            error={errorOf('password')}
            hint={!errorOf('password') && passwordHint}
            aside={passwordAside}
          >
            <PasswordInput
              visible={form.passwordVisible}
              onVisibleChange={form.setPasswordVisible}
              autoComplete={newPassword ? 'new-password' : 'current-password'}
              onClear={() => form.clear('password')}
              clearLabel={t('clearPassword')}
              showLabel={t('show')}
              hideLabel={t('hide')}
              {...register('password')}
            />
          </Field>
        </div>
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
        {error && !form.refusedField && !wrongField && (
          <p className="text-balance text-danger">{error}</p>
        )}
      </div>
    </form>
  );
}
