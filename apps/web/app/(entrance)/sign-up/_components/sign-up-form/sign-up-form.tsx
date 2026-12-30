import { useTranslations } from 'next-intl';
import { signUpSchema, type SignUp } from '@retrovia/shared/schemas/sign-up';
import {
  AccountForm,
  EmailField,
  NewPasswordField,
  useAccountForm,
  useEmailErrorText,
  useNewPasswordErrorText,
} from '../../../_components/account-form';
import { useApiErrorText } from '@/hooks/use-api-error-text';
import { ApiError } from '@/lib/api/api-error';
import { HttpStatus } from '@/lib/api/http-status';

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
  const emailErrorText = useEmailErrorText();
  const passwordErrorText = useNewPasswordErrorText();
  const form = useAccountForm({
    schema: signUpSchema,
    errorText: (field, value, code) =>
      field === 'email'
        ? emailErrorText(value, code)
        : passwordErrorText(value, code),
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
      saving={saving}
      submitText={t('title')}
      savingText={t('saving')}
      error={getErrorText()}
    >
      <EmailField
        form={form}
        defaultValue={defaultEmail}
        focused={focusEmail}
      />
      <NewPasswordField form={form} />
    </AccountForm>
  );
}
