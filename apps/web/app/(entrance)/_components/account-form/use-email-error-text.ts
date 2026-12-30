import { useTranslations } from 'next-intl';

const INVALID = ['invalid_format', 'too_big'];

export function useEmailErrorText() {
  const t = useTranslations('accountForm');
  const unknown = useTranslations('fieldErrors')('unknown');

  return (value: unknown, code = '') => {
    if (!value) return t('emailMissing');
    return INVALID.includes(code) ? t('emailInvalid') : unknown;
  };
}
