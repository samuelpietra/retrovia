import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { brand } from '@retrovia/shared';
import { newPasswordSchema } from '@retrovia/shared/schemas/new-password';
import { getTranslations } from 'next-intl/server';
import { getLinkTokenCookie } from '@/lib/security/link-token';
import { NewPassword } from './_components/new-password';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('newPassword');
  return { title: `${t('title')} · ${brand.name}` };
}

type NewPasswordPageProps = { params: Promise<{ link?: string[] }> };

export default async function NewPasswordPage({
  params,
}: NewPasswordPageProps) {
  const { link = [] } = await params;
  const cookie = (await cookies()).get(getLinkTokenCookie(link.join('/')));
  const token = newPasswordSchema.shape.token.safeParse(cookie?.value);
  if (!token.success) redirect('/forgot-password');

  return <NewPassword token={token.data} />;
}
