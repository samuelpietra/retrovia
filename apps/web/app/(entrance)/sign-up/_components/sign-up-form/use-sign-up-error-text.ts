import {
  COMMON_PASSWORD,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  type SignUp,
} from '@retrovia/shared/schemas/sign-up';
import { useTranslations } from 'next-intl';
import { useEmailErrorText } from '../../../_components/account-form';

export function useSignUpErrorText() {
  const t = useTranslations('signUp.errors');
  const unknown = useTranslations('fieldErrors')('unknown');
  const emailErrorText = useEmailErrorText();

  const passwordTexts: Partial<Record<string, string>> = {
    invalid_format: t('passwordNotPlain'),
    too_small: t('passwordShort', { min: PASSWORD_MIN_LENGTH }),
    too_big: t('passwordLong', { max: PASSWORD_MAX_LENGTH }),
    [COMMON_PASSWORD]: t('passwordCommon'),
  };

  return (field: keyof SignUp, value: unknown, code = '') => {
    if (field === 'email') return emailErrorText(value, code);
    return value ? (passwordTexts[code] ?? unknown) : t('passwordMissing');
  };
}
