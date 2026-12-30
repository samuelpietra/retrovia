import type { ReactNode } from 'react';
import type { Locale } from '@retrovia/shared';
import { render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { loadMessages } from '@/i18n/messages';

export async function withIntl(ui: ReactNode, locale: Locale = 'en') {
  const messages = await loadMessages[locale]();
  return (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="UTC">
      {ui}
    </NextIntlClientProvider>
  );
}

export async function renderWithIntl(ui: ReactNode, locale?: Locale) {
  return render(await withIntl(ui, locale));
}
