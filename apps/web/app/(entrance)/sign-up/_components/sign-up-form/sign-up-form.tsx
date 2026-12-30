import { useTranslations } from 'next-intl';
import {
  PASSWORD_MIN_LENGTH,
  signUpSchema,
  type SignUp,
} from '@retrovia/shared/schemas/sign-up';
import { AccountForm, useAccountForm } from '../../../_components/account-form';
import { useApiErrorText } from '@/hooks/use-api-error-text';
import { ApiError } from '@/lib/api/api-error';
import { HttpStatus } from '@/lib/api/http-status';
import { PasswordTip } from '../password-tip';
import { useSignUpErrorText } from './use-sign-up-error-text';

type SignUpFormProps = {
  defaultEmail: string;
  focusEmail: boolean;
  saving: boolean;
  error: unknown;
  onEdit: (email: string) => void;
  onSubmit: (account: SignUp) => void;
};

export function SignUpForm({
  defaultEmail,
  focusEmail,
  saving,
  error,
  onEdit,
  onSubmit,
}: SignUpFormProps) {
  const t = useTranslations('signUp');
  const apiErrorText = useApiErrorText();
  const form = useAccountForm({
    schema: signUpSchema,
    errorText: useSignUpErrorText(),
    defaultEmail,
    apiError: error,
    onEdit,
    onSubmit,
  });

  function getErrorText() {
    if (!error) return undefined;
    const closed =
      error instanceof ApiError && error.status === HttpStatus.FORBIDDEN;
    return closed ? t('closed') : apiErrorText(error);
  }

  return (
    <AccountForm
      form={form}
      defaultEmail={defaultEmail}
      focusEmail={focusEmail}
      newPassword
      passwordHint={t('passwordHint', { min: PASSWORD_MIN_LENGTH })}
      passwordAside={
        <PasswordTip onUse={form.fillPassword} onUsed={form.focusPassword} />
      }
      saving={saving}
      submitText={t('title')}
      savingText={t('saving')}
      error={getErrorText()}
    />
  );
}
