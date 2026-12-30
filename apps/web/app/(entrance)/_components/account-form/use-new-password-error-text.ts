import {
  COMMON_PASSWORD,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '@retrovia/shared/schemas/sign-up';
import { useTranslations } from 'next-intl';

export function useNewPasswordErrorText() {
  const t = useTranslations('choosePassword');
  const unknown = useTranslations('fieldErrors')('unknown');

  const texts: Partial<Record<string, string>> = {
    invalid_format: t('notPlain'),
    too_small: t('short', { min: PASSWORD_MIN_LENGTH }),
    too_big: t('long', { max: PASSWORD_MAX_LENGTH }),
    [COMMON_PASSWORD]: t('common'),
  };

  return (value: unknown, code = '') =>
    value ? (texts[code] ?? unknown) : t('missing');
}
