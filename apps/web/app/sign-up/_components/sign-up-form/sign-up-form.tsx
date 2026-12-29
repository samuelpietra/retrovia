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
import { countCharacters, useSignUpErrorText } from './use-sign-up-error-text';

export type PasswordLimits = { min: number; max: number };

type SignUpFormProps = {
  defaultEmail: string;
  passwordLimits: PasswordLimits;
  saving: boolean;
  error: unknown;
  onSubmit: (account: SignUpDto) => void;
};

export function SignUpForm({
  defaultEmail,
  passwordLimits,
  saving,
  error,
  onSubmit,
}: SignUpFormProps) {
  const t = useTranslations('signUp');
  const apiErrorText = useApiErrorText();
  const fieldErrorText = useSignUpErrorText(passwordLimits);
  const form = useRef<HTMLFormElement>(null);
  const [submitted, setSubmitted] = useState({ email: '', passwordLength: 0 });
  const [edited, setEdited] = useState({ email: false, password: false });

  const codes = getFieldErrorCodes(error);
  const emailError =
    codes.email &&
    !edited.email &&
    fieldErrorText.email(codes.email, submitted.email);
  const passwordError =
    codes.password &&
    !edited.password &&
    fieldErrorText.password(codes.password, submitted.passwordLength);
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
    // Read from the page, because people type before React is there to listen.
    const fields = new FormData(event.currentTarget);
    const email = fields.get('email') as string | null;
    const password = fields.get('password') as string | null;
    // While a request is on its way, the fields are disabled and have no values.
    if (email === null || password === null) return;

    // Enter leaves the focus on a field that is about to be disabled.
    event.currentTarget
      .querySelector<HTMLButtonElement>('button[type="submit"]')
      ?.focus();
    setEdited({ email: false, password: false });
    setSubmitted({ email, passwordLength: countCharacters(password) });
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
            // Only filled when the person came back to fix it.
            autoFocus={Boolean(defaultEmail)}
            defaultValue={defaultEmail}
            onChange={() => setEdited((fields) => ({ ...fields, email: true }))}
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
            onChange={() =>
              setEdited((fields) => ({ ...fields, password: true }))
            }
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
