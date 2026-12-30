import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { brand } from '@retrovia/shared';
import { newPasswordSchema } from '@retrovia/shared/schemas/new-password';
import { getTranslations } from 'next-intl/server';
import { LINK_TOKEN_COOKIE } from '@/lib/security/link-token';
import { NewPassword } from './_components/new-password';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('newPassword');
  return { title: `${t('title')} · ${brand.name}` };
}

export default async function NewPasswordPage() {
  const cookie = (await cookies()).get(LINK_TOKEN_COOKIE)?.value;
  const token = newPasswordSchema.shape.token.safeParse(cookie);
  if (!token.success) redirect('/forgot-password');

  return <NewPassword token={token.data} />;
}
