import {
  PASSWORD_MAX_LENGTH as max,
  PASSWORD_MIN_LENGTH as min,
  PLAIN_TEXT,
} from '@retrovia/shared/schemas/sign-up';
import { useTranslations } from 'next-intl';

export function useSignUpErrorText() {
  const t = useTranslations('signUp.errors');
  const unknown = useTranslations('fieldErrors')('unknown');

  return {
    /** A code only comes from the API. The form's own rules don't need one. */
    email(email: string, code = 'invalid_format') {
      if (!email) return t('emailMissing');
      return code === 'invalid_format' ? t('emailInvalid') : unknown;
    },
    password(password: string, code = '') {
      const count = password.length;
      if (count === 0) return t('passwordMissing');
      if (!PLAIN_TEXT.test(password)) return t('passwordNotPlain');
      if (count < min) return t('passwordShort', { min });
      if (count > max) return t('passwordLong', { max });
      return code === 'common_password' ? t('passwordCommon') : unknown;
    },
  };
}
