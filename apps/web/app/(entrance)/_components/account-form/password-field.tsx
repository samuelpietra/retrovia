import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Field } from '@/components/ui/field';
import { PasswordInput } from '@/components/ui/password-input';
import type { AccountFormState } from './use-account-form';

type PasswordFieldProps = {
  form: AccountFormState;
  autoComplete: 'current-password' | 'new-password';
  hint?: string;
  aside?: ReactNode;
};

export function PasswordField({
  form,
  autoComplete,
  hint,
  aside,
}: PasswordFieldProps) {
  const t = useTranslations('accountForm');
  const error = form.errorOf('password');

  return (
    <div onBlur={form.checkOnLeave('password')}>
      <Field
        label={t('password')}
        error={error}
        hint={!error && hint}
        aside={aside}
      >
        <PasswordInput
          visible={form.passwordVisible}
          onVisibleChange={form.setPasswordVisible}
          autoComplete={autoComplete}
          onClear={() => form.clear('password')}
          clearLabel={t('clearPassword')}
          showLabel={t('show')}
          hideLabel={t('hide')}
          {...form.register('password')}
        />
      </Field>
    </div>
  );
}
