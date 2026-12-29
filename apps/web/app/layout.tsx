import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Overpass } from 'next/font/google';
import { brand } from '@retrovia/shared';
import './globals.css';

const overpass = Overpass({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-overpass',
});

export const metadata: Metadata = {
  title: `${brand.name} · ${brand.descriptor}`,
  description: brand.tagline,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={overpass.variable}>
      <body>{children}</body>
    </html>
  );
}
