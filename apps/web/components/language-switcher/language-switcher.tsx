'use client';

import { startTransition, useActionState, useOptimistic } from 'react';
import { locales, type Locale } from '@retrovia/shared';
import { useLocale, useTranslations } from 'next-intl';
import { Field } from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { setLocale } from '@/i18n/set-locale';

const languageNames: Record<Locale, string> = {
  en: 'English',
  'pt-BR': 'Português',
};

export function LanguageSwitcher() {
  const t = useTranslations('language');
  const locale = useLocale();
  const [selected, select] = useOptimistic<Locale>(locale);
  const [failed, save, saving] = useActionState(
    async (_failed: boolean, choice: Locale) => {
      select(choice);
      try {
        await setLocale(choice);
        return false;
      } catch {
        return true;
      }
    },
    false,
  );

  return (
    <Field
      label={t('label')}
      error={failed ? <span role="alert">{t('error')}</span> : null}
    >
      <RadioGroup
        value={selected}
        onValueChange={(choice) => {
          if (!saving) startTransition(() => save(choice as Locale));
        }}
      >
        {locales.map((option) => (
          <RadioGroupItem key={option} value={option} lang={option}>
            {languageNames[option]}
          </RadioGroupItem>
        ))}
      </RadioGroup>
    </Field>
  );
}
