import { useTranslations } from 'next-intl';
import { useFieldErrorText } from '@/hooks/use-field-error-text';
import {
  signUpBodyPasswordMax as max,
  signUpBodyPasswordMin as min,
} from '@/lib/api/generated/schemas';
import { isPlain, isShortEnough } from './sign-up-schema';

export function useSignUpErrorText() {
  const t = useTranslations('signUp.errors');
  const fieldErrorText = useFieldErrorText();

  return {
    /** A code only comes from the API. The form's own rules don't need one. */
    email(email: string, code = 'isEmail') {
      if (!email) return t('emailMissing');
      if (!isPlain(email.replaceAll(' ', ''))) return t('emailAccent');
      if (!isShortEnough(email)) return t('emailLong');
      return code === 'isEmail' ? t('emailIncomplete') : fieldErrorText(code);
    },
    password(password: string, code = '') {
      const count = password.length;
      if (count === 0) return t('passwordMissing');
      if (/\s/.test(password)) return t('passwordSpace');
      if (!isPlain(password)) return t('passwordAccent');
      if (count < min) return t('passwordShort', { count, min });
      if (count > max) return t('passwordLong', { count, max });
      return code === 'isNotCommonPassword'
        ? t('passwordCommon')
        : fieldErrorText(code);
    },
  };
}
