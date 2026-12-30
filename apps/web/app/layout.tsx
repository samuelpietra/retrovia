import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { brand } from '@retrovia/shared';
import { NextIntlClientProvider, useLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { overpass } from './font';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('brand');
  return {
    title: `${brand.name} · ${t('descriptor')}`,
    description: t('tagline'),
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={useLocale()} className={overpass.variable}>
      <body>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
