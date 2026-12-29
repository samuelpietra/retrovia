'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { useApiErrorText } from '@/hooks/use-api-error-text';
import { ApiError } from '@/lib/api/api-error';
import { getFieldErrorCodes } from '@/lib/api/field-errors';
import type { SignUpDto } from '@/lib/api/generated/client';
import { HttpStatus } from '@/lib/api/http-status';
import { useSignUpErrorText } from './use-sign-up-error-text';

export type PasswordLimits = { min: number; max: number };

type SignUpFormProps = {
  email: string;
  onEmailChange: (email: string) => void;
  passwordLimits: PasswordLimits;
  saving: boolean;
  error: unknown;
  onSubmit: (account: SignUpDto) => void;
};

export function SignUpForm({
  email,
  onEmailChange,
  passwordLimits,
  saving,
  error,
  onSubmit,
}: SignUpFormProps) {
  const t = useTranslations('signUp');
  const apiErrorText = useApiErrorText();
  const fieldErrorText = useSignUpErrorText(passwordLimits);
  const form = useRef<HTMLFormElement>(null);
  const [password, setPassword] = useState('');
  const [edited, setEdited] = useState({ email: false, password: false });

  const codes = getFieldErrorCodes(error);
  const emailError =
    codes.email && !edited.email && fieldErrorText.email(codes.email, email);
  const passwordError =
    codes.password &&
    !edited.password &&
    fieldErrorText.password(codes.password, password);
  const refusedField = Boolean(codes.email ?? codes.password);

  useEffect(() => {
    if (error) {
      form.current
        ?.querySelector<HTMLInputElement>('[aria-invalid="true"]')
        ?.focus();
    }
  }, [error]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setEdited({ email: false, password: false });
    onSubmit({ email, password });
  }

  function getFormErrorText() {
    const closed =
      error instanceof ApiError && error.status === HttpStatus.FORBIDDEN;
    return closed ? t('closed') : apiErrorText(error);
  }

  return (
    // Posting keeps the password out of the address if the page's script never loads.
    <form ref={form} method="post" onSubmit={submit} noValidate>
      <fieldset disabled={saving} className="grid gap-4">
        <Field label={t('email')} error={emailError}>
          <Input
            type="email"
            name="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            // Only filled at first when the person came back to fix it.
            autoFocus={Boolean(email)}
            value={email}
            onChange={(event) => {
              onEmailChange(event.target.value);
              setEdited((fields) => ({ ...fields, email: true }));
            }}
          />
        </Field>
        <Field
          label={t('password')}
          error={passwordError}
          hint={
            !passwordError && t('passwordHint', { min: passwordLimits.min })
          }
        >
          <PasswordInput
            name="password"
            autoComplete="new-password"
            showLabel={t('show')}
            hideLabel={t('hide')}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setEdited((fields) => ({ ...fields, password: true }));
            }}
          />
        </Field>
      </fieldset>
      <Button
        type="submit"
        variant="highlight"
        loading={saving}
        className="mt-6"
      >
        {saving ? t('saving') : t('title')}
      </Button>
      <p role="alert" className="pt-3 text-small font-semibold text-danger">
        {Boolean(error) && !refusedField && getFormErrorText()}
      </p>
    </form>
  );
}
