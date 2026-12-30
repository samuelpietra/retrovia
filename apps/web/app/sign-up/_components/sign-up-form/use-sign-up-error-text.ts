import {
  COMMON_PASSWORD,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  type SignUp,
} from '@retrovia/shared/schemas/sign-up';
import { useTranslations } from 'next-intl';

/** The text for an error code, from the form's own check or from the API. */
export function useSignUpErrorText() {
  const t = useTranslations('signUp.errors');
  const unknown = useTranslations('fieldErrors')('unknown');

  const missing = { email: t('emailMissing'), password: t('passwordMissing') };
  const texts: Record<keyof SignUp, Partial<Record<string, string>>> = {
    email: {
      invalid_format: t('emailInvalid'),
      too_big: t('emailInvalid'),
    },
    password: {
      invalid_format: t('passwordNotPlain'),
      too_small: t('passwordShort', { min: PASSWORD_MIN_LENGTH }),
      too_big: t('passwordLong', { max: PASSWORD_MAX_LENGTH }),
      [COMMON_PASSWORD]: t('passwordCommon'),
    },
  };

  return (field: keyof SignUp, value: unknown, code = '') =>
    value ? (texts[field][code] ?? unknown) : missing[field];
}
