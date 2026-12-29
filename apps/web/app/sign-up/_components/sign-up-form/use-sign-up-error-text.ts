import { useTranslations } from 'next-intl';
import { useFieldErrorText } from '@/hooks/use-field-error-text';
import type { PasswordLimits } from './sign-up-form';

// The API counts an accented letter as one character, however it was typed.
function countCharacters(text: string) {
  return [...text.normalize('NFC')].length;
}

export function useSignUpErrorText({ min, max }: PasswordLimits) {
  const t = useTranslations('signUp.errors');
  const fieldErrorText = useFieldErrorText();

  return {
    email(code: string, email: string) {
      if (!email) return t('emailMissing');
      return code === 'isEmail' ? t('emailIncomplete') : fieldErrorText(code);
    },
    password(code: string, password: string) {
      const count = countCharacters(password);
      if (count === 0) return t('passwordMissing');
      if (count < min) return t('passwordShort', { count, min });
      if (count > max) return t('passwordLong', { count, max });
      return code === 'isNotCommonPassword'
        ? t('passwordCommon')
        : fieldErrorText(code);
    },
  };
}
