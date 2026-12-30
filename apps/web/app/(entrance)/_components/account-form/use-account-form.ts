import {
  useEffect,
  useEffectEvent,
  useState,
  type FocusEvent,
  type FormEvent,
} from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { SignUp } from '@retrovia/shared/schemas/sign-up';
import { useForm } from 'react-hook-form';
import type { ZodMiniType } from 'zod/mini';
import { getFieldErrorCodes } from '@/lib/api/field-errors';

type Account = SignUp;
type FieldName = keyof Account;

const FIELDS: FieldName[] = ['email', 'password'];

type AccountFormOptions<Values extends Partial<Account>> = {
  /** Has the fields that this form shows. */
  schema: ZodMiniType<Values, Values>;
  /** The text for an error code, from the form's own check or from the API. */
  errorText: (field: FieldName, value: unknown, code?: string) => string;
  defaultEmail: string;
  apiError: unknown;
  onEdit: (email: string) => void;
  onSubmit: (account: Values) => void;
};

export type AccountFormState = ReturnType<typeof useAccountForm>;

/**
 * An error shows up when the person leaves the field, and follows each key
 * until it is fixed. The API's own errors land on the same fields.
 */
export function useAccountForm<Values extends Partial<Account>>({
  schema,
  errorText,
  defaultEmail,
  apiError,
  onEdit,
  onSubmit,
}: AccountFormOptions<Values>) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const form = useForm<Account>({
    // Without defaults, the form keeps what was typed before the page was ready.
    defaultValues: defaultEmail ? { email: defaultEmail } : undefined,
    reValidateMode: 'onSubmit',
    resolver: zodResolver(
      schema as ZodMiniType<Account, Account>,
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

  // The person already left this email, on the screen it came from.
  const { trigger } = form;
  const [cameWithEmail] = useState(defaultEmail !== '');
  useEffect(() => {
    if (cameWithEmail) void trigger('email');
  }, [cameWithEmail, trigger]);

  function submit(event: FormEvent<HTMLFormElement>) {
    const button = event.currentTarget.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    // Out of sight while it is sent, and out of the browser's history of text fields.
    setPasswordVisible(false);
    void form.handleSubmit((account) => {
      // Enter leaves the focus on a field that is about to be disabled.
      button?.focus();
      onSubmit(account as Partial<Account> as Values);
    })(event);
  }

  return {
    isValid,
    register: (name: FieldName) =>
      form.register(name, {
        onChange: () => {
          onEdit(form.getValues('email'));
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
    clear: (name: FieldName) => {
      form.resetField(name, { defaultValue: '' });
      onEdit(form.getValues('email'));
    },
    passwordVisible,
    setPasswordVisible,
    fillPassword: (password: string) => {
      form.setValue('password', password, { shouldValidate: true });
      setPasswordVisible(true);
    },
    focusPassword: () => form.setFocus('password'),
    refusedField: FIELDS.some((name) => getFieldErrorCodes(apiError)[name]),
  };
}
