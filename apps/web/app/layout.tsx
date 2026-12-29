import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Overpass } from 'next/font/google';
import { brand } from '@retrovia/shared';
import { NextIntlClientProvider, useLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import './globals.css';

const overpass = Overpass({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-overpass',
});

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
