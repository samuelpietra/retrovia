'use client';

import { brand } from '@retrovia/shared';
import en from '@retrovia/shared/messages/en.json';
import ptBR from '@retrovia/shared/messages/pt-BR.json';
import { NextIntlClientProvider } from 'next-intl';
import { ErrorPage } from '@/components/error-page';
import { resolveLocale } from '@/i18n/locale';
import { overpass } from './font';
import './globals.css';

const messages = { en, 'pt-BR': ptBR };

export default function LayoutError({ retry }: { retry: () => void }) {
  const locale = resolveLocale(
    typeof document === 'undefined' ? undefined : document.documentElement.lang,
    typeof navigator === 'undefined' ? null : navigator.languages.join(),
  );
  return (
    <html lang={locale} className={overpass.variable}>
      <body>
        <title>{`${messages[locale].errorPage.title} · ${brand.name}`}</title>
        <NextIntlClientProvider locale={locale} messages={messages[locale]}>
          <ErrorPage retry={retry} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
