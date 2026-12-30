import { useTranslations } from 'next-intl';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import type { AccountFormState } from './use-account-form';

type EmailFieldProps = {
  form: AccountFormState;
  defaultValue: string;
  /** For someone who came back to fix it. */
  focused?: boolean;
};

export function EmailField({ form, defaultValue, focused }: EmailFieldProps) {
  const t = useTranslations('accountForm');
  const error = form.errorOf('email');

  return (
    <div onBlur={form.checkOnLeave('email')}>
      <Field label={t('email')} error={error}>
        <Input
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus={focused}
          defaultValue={defaultValue}
          onClear={() => form.clear('email')}
          clearLabel={t('clearEmail')}
          placeholder={t('emailPlaceholder')}
          {...form.register('email')}
        />
      </Field>
    </div>
  );
}
