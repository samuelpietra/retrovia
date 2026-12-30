import type { Metadata } from 'next';
import { brand } from '@retrovia/shared';
import { getTranslations } from 'next-intl/server';
import { SignIn } from './_components/sign-in';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('signIn');
  return { title: `${t('title')} · ${brand.name}` };
}

export default function SignInPage() {
  return <SignIn />;
}
