import { useTranslations } from 'next-intl';
import { useFieldErrorText } from '@/hooks/use-field-error-text';
import type { PasswordLimits } from './sign-up-form';

/** The same count as the API: an accented letter or an emoji is one character. */
export function countCharacters(text: string) {
  const joined = text.normalize('NFC').replace(/[\uFE0E\uFE0F]/g, '');
  return [...joined].length;
}

export function useSignUpErrorText({ min, max }: PasswordLimits) {
  const t = useTranslations('signUp.errors');
  const fieldErrorText = useFieldErrorText();

  return {
    email(code: string, email: string) {
      if (!email) return t('emailMissing');
      return code === 'isEmail' ? t('emailIncomplete') : fieldErrorText(code);
    },
    password(code: string, count: number) {
      if (count === 0) return t('passwordMissing');
      if (count < min) return t('passwordShort', { count, min });
      if (count > max) return t('passwordLong', { count, max });
      return code === 'isNotCommonPassword'
        ? t('passwordCommon')
        : fieldErrorText(code);
    },
  };
}
