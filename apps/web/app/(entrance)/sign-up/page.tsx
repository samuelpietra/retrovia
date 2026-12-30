import type { Metadata } from 'next';
import { brand } from '@retrovia/shared';
import { getTranslations } from 'next-intl/server';
import { SignUp } from './_components/sign-up';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('signUp');
  return { title: `${t('title')} · ${brand.name}` };
}

export default function SignUpPage() {
  return <SignUp />;
}
