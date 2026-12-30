import { useEffect, useEffectEvent } from 'react';
import { signInSchema, type SignIn } from '@retrovia/shared/schemas/sign-in';
import { useTranslations } from 'next-intl';
import {
  AccountForm,
  useAccountForm,
  useEmailErrorText,
} from '../../../_components/account-form';
import { useApiErrorText } from '@/hooks/use-api-error-text';
import { ApiError } from '@/lib/api/api-error';
import { HttpStatus } from '@/lib/api/http-status';

type SignInFormProps = {
  defaultEmail: string;
  focusEmail: boolean;
  saving: boolean;
  error: unknown;
  onEdit: (email: string) => void;
  onSubmit: (account: SignIn) => void;
};

export function SignInForm({
  defaultEmail,
  focusEmail,
  saving,
  error,
  onEdit,
  onSubmit,
}: SignInFormProps) {
  const t = useTranslations('signIn');
  const unknown = useTranslations('fieldErrors')('unknown');
  const apiErrorText = useApiErrorText();
  const emailErrorText = useEmailErrorText();
  const form = useAccountForm({
    schema: signInSchema,
    errorText: (field, value, code) =>
      field === 'email' ? emailErrorText(value, code) : unknown,
    defaultEmail,
    apiError: error,
    onEdit,
    onSubmit,
  });
  const wrong =
    error instanceof ApiError && error.status === HttpStatus.UNAUTHORIZED;

  const { focusPassword } = form;
  const tryAgain = useEffectEvent(focusPassword);
  useEffect(() => {
    if (wrong) tryAgain();
  }, [wrong]);

  function getErrorText() {
    if (!error) return undefined;
    return wrong ? t('wrong') : apiErrorText(error);
  }

  return (
    <AccountForm
      form={form}
      defaultEmail={defaultEmail}
      focusEmail={focusEmail}
      saving={saving}
      submitText={t('title')}
      savingText={t('saving')}
      error={getErrorText()}
    />
  );
}
