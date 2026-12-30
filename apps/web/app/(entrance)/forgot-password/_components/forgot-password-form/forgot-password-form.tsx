import {
  type ForgotPassword,
  forgotPasswordSchema,
} from '@retrovia/shared/schemas/new-password';
import { useTranslations } from 'next-intl';
import {
  AccountForm,
  EmailField,
  useAccountForm,
  useEmailErrorText,
} from '../../../_components/account-form';
import { useApiErrorText } from '@/hooks/use-api-error-text';

type ForgotPasswordFormProps = {
  defaultEmail: string;
  focusEmail: boolean;
  saving: boolean;
  error: unknown;
  onEdit: (email: string) => void;
  onSubmit: (body: ForgotPassword) => void;
};

export function ForgotPasswordForm({
  defaultEmail,
  focusEmail,
  saving,
  error,
  onEdit,
  onSubmit,
}: ForgotPasswordFormProps) {
  const t = useTranslations('forgotPassword');
  const apiErrorText = useApiErrorText();
  const emailErrorText = useEmailErrorText();
  const form = useAccountForm({
    schema: forgotPasswordSchema,
    errorText: (_, value, code) => emailErrorText(value, code),
    defaultEmail,
    apiError: error,
    onEdit,
    onSubmit,
  });

  return (
    <AccountForm
      form={form}
      saving={saving}
      submitText={t('submit')}
      savingText={t('saving')}
      error={error ? apiErrorText(error) : undefined}
    >
      <EmailField
        form={form}
        defaultValue={defaultEmail}
        focused={focusEmail}
      />
    </AccountForm>
  );
}
