import { useTranslations } from 'next-intl';
import type { Messages } from '@/i18n/messages';

export function useFieldErrorText() {
  const t = useTranslations('fieldErrors');

  return (code: string) => {
    // The API sends the name of any class-validator rule, not only the ones translated.
    const known = code as keyof Messages['fieldErrors'];
    return t.has(known) ? t(known) : t('unknown');
  };
}
