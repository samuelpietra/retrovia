import type { Metadata } from 'next';
import { brand } from '@retrovia/shared';
import { getTranslations } from 'next-intl/server';
import { ForgotPassword } from './_components/forgot-password';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('forgotPassword');
  return { title: `${t('title')} · ${brand.name}` };
}

export default function ForgotPasswordPage() {
  return <ForgotPassword />;
}
