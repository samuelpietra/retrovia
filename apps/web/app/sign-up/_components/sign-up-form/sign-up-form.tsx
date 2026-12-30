'use client';

import { useState, type FormEvent } from 'react';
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
import { PasswordTip } from '../password-tip';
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
  const [passwordVisible, setPasswordVisible] = useState(false);
  const form = useSignUpForm({ defaultEmail, apiError: error, onSubmit });
  const { register, errorOf, checkOnLeave, refusedField } = form;

  function submit(event: FormEvent<HTMLFormElement>) {
    // Out of sight while it is sent, and out of the browser's history of text fields.
    setPasswordVisible(false);
    form.submit(event);
  }

  function fillPassword(password: string) {
    form.fillPassword(password);
    setPasswordVisible(true);
  }

  const wrongField = errorOf('email') ?? errorOf('password');
  const showFormError = Boolean(error) && !refusedField && !wrongField;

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
            hint={
              !errorOf('password') &&
              t('passwordHint', { min: signUpBodyPasswordMin })
            }
            aside={
              <PasswordTip onUse={fillPassword} onUsed={form.focusPassword} />
            }
          >
            <PasswordInput
              visible={passwordVisible}
              onVisibleChange={setPasswordVisible}
              autoComplete="new-password"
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
        {saving ? t('saving') : t('title')}
      </Button>
      <div role="alert" className="pt-3 text-small font-semibold">
        {showFormError && <p className="text-danger">{getFormErrorText()}</p>}
      </div>
    </form>
  );
}
