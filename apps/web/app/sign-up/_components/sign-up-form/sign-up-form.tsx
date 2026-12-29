'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { useApiErrorText } from '@/hooks/use-api-error-text';
import { ApiError } from '@/lib/api/api-error';
import type { SignUpDto } from '@/lib/api/generated/client';
import { signUpBodyPasswordMin } from '@/lib/api/generated/schemas';
import { HttpStatus } from '@/lib/api/http-status';
import { useSignUpForm } from './use-sign-up-form';

type SignUpFormProps = {
  defaultEmail: string;
  saving: boolean;
  error: unknown;
  onSubmit: (account: SignUpDto) => void;
};

export function SignUpForm({
  defaultEmail,
  saving,
  error,
  onSubmit,
}: SignUpFormProps) {
  const t = useTranslations('signUp');
  const apiErrorText = useApiErrorText();
  const { register, errorOf, checkOnLeave, submit, refusedField } =
    useSignUpForm({ defaultEmail, apiError: error, onSubmit });

  function getFormErrorText() {
    const closed =
      error instanceof ApiError && error.status === HttpStatus.FORBIDDEN;
    return closed ? t('closed') : apiErrorText(error);
  }

  return (
    // Posting keeps the password out of the address if the page's script never loads.
    <form method="post" onSubmit={submit} noValidate>
      <fieldset disabled={saving} className="grid gap-4">
        <div onBlur={checkOnLeave('email')}>
          <Field label={t('email')} error={errorOf('email')}>
            <Input
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              // Only filled when the person came back to fix it.
              autoFocus={Boolean(defaultEmail)}
              defaultValue={defaultEmail}
              {...register('email')}
            />
          </Field>
        </div>
        <div onBlur={checkOnLeave('password')}>
          <Field
            label={t('password')}
            error={errorOf('password')}
            hint={
              !errorOf('password') &&
              t('passwordHint', { min: signUpBodyPasswordMin })
            }
          >
            <PasswordInput
              autoComplete="new-password"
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
        // An error that shows up on leaving a field would move the button away from the click.
        onMouseDown={(event) => event.preventDefault()}
      >
        {saving ? t('saving') : t('title')}
      </Button>
      <div role="alert" className="pt-3 text-small font-semibold">
        {Boolean(error) && !refusedField && (
          <p className="error-text">{getFormErrorText()}</p>
        )}
      </div>
    </form>
  );
}
