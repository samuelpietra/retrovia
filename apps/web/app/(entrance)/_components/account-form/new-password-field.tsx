import { PASSWORD_MIN_LENGTH } from '@retrovia/shared/schemas/sign-up';
import { useTranslations } from 'next-intl';
import { PasswordTip } from '../password-tip';
import { PasswordField } from './password-field';
import type { AccountFormState } from './use-account-form';

export function NewPasswordField({ form }: { form: AccountFormState }) {
  const t = useTranslations('choosePassword');

  return (
    <PasswordField
      form={form}
      autoComplete="new-password"
      hint={t('hint', { min: PASSWORD_MIN_LENGTH })}
      aside={
        <PasswordTip onUse={form.fillPassword} onUsed={form.focusPassword} />
      }
    />
  );
}
