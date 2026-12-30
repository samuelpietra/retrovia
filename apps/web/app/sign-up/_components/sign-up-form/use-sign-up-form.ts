import {
  useEffect,
  useEffectEvent,
  type FocusEvent,
  type FormEvent,
} from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { signUpSchema, type SignUp } from '@retrovia/shared/schemas/sign-up';
import { useForm } from 'react-hook-form';
import { getFieldErrorCodes } from '@/lib/api/field-errors';
import { useSignUpErrorText } from './use-sign-up-error-text';

type FieldName = keyof SignUp;

const FIELDS: FieldName[] = ['email', 'password'];

type SignUpFormOptions = {
  defaultEmail: string;
  apiError: unknown;
  onSubmit: (account: SignUp) => void;
};

/**
 * An error shows up when the person leaves the field, and follows each key
 * until it is fixed. The API's own errors land on the same fields.
 */
export function useSignUpForm({
  defaultEmail,
  apiError,
  onSubmit,
}: SignUpFormOptions) {
  const errorText = useSignUpErrorText();
  const form = useForm<SignUp>({
    // Without defaults, the form keeps what was typed before the page was ready.
    defaultValues: defaultEmail ? { email: defaultEmail } : undefined,
    reValidateMode: 'onSubmit',
    resolver: zodResolver(
      signUpSchema,
      {
        error: ({ path, input, code }) =>
          errorText(path?.[0] as FieldName, input, code),
      },
      { raw: true },
    ),
  });
  const { errors, isValid } = form.formState;

  const showApiErrors = useEffectEvent((error: unknown) => {
    const codes = getFieldErrorCodes(error);
    const refused = FIELDS.filter((name) => codes[name]);
    for (const name of refused) {
      const message = errorText(name, form.getValues(name), codes[name]);
      form.setError(name, { type: 'api', message });
    }
    if (refused[0]) form.setFocus(refused[0]);
  });
  useEffect(() => showApiErrors(apiError), [apiError]);

  function submit(event: FormEvent<HTMLFormElement>) {
    const button = event.currentTarget.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    void form.handleSubmit((account) => {
      // Enter leaves the focus on a field that is about to be disabled.
      button?.focus();
      onSubmit(account);
    })(event);
  }

  return {
    isValid,
    register: (name: FieldName) =>
      form.register(name, {
        onChange: () => {
          if (errors[name]) void form.trigger(name);
        },
      }),
    errorOf: (name: FieldName) => errors[name]?.message,
    checkOnLeave: (name: FieldName) => (event: FocusEvent) => {
      const stillInside = event.currentTarget.contains(event.relatedTarget);
      const unchecked = !errors[name] && form.getValues(name);
      if (!stillInside && unchecked) void form.trigger(name);
    },
    submit,
    clear: (name: FieldName) => form.resetField(name, { defaultValue: '' }),
    fillPassword: (password: string) =>
      form.setValue('password', password, { shouldValidate: true }),
    focusPassword: () => form.setFocus('password'),
    refusedField: FIELDS.some((name) => getFieldErrorCodes(apiError)[name]),
  };
}
