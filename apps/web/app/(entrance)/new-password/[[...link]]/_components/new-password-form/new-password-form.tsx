import { newPasswordSchema } from '@retrovia/shared/schemas/new-password';
import { useTranslations } from 'next-intl';
import * as zod from 'zod/mini';
import {
  AccountForm,
  NewPasswordField,
  useAccountForm,
  useNewPasswordErrorText,
} from '../../../../_components/account-form';
import { useApiErrorText } from '@/hooks/use-api-error-text';

const schema = zod.pick(newPasswordSchema, { password: true });

type NewPasswordFormProps = {
  saving: boolean;
  error: unknown;
  onEdit: () => void;
  onSubmit: (body: zod.infer<typeof schema>) => void;
};

export function NewPasswordForm({
  saving,
  error,
  onEdit,
  onSubmit,
}: NewPasswordFormProps) {
  const t = useTranslations('newPassword');
  const apiErrorText = useApiErrorText();
  const passwordErrorText = useNewPasswordErrorText();
  const form = useAccountForm({
    schema,
    errorText: (_, value, code) => passwordErrorText(value, code),
    defaultEmail: '',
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
      <NewPasswordField form={form} />
    </AccountForm>
  );
}
