import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { brand } from '@retrovia/shared';

export const metadata: Metadata = {
  title: `${brand.name} · ${brand.descriptor}`,
  description: brand.tagline,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
