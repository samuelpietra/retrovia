import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { brand } from '@retrovia/shared';
import { confirmationLinkSchema } from '@retrovia/shared/schemas/confirm-email';
import { getTranslations } from 'next-intl/server';
import { ApiProvider } from '@/components/api-provider';
import { LINK_TOKEN_COOKIE } from '@/lib/security/link-token';
import { ConfirmEmail } from './_components/confirm-email';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('signUp.sent');
  return { title: `${t('title')} · ${brand.name}` };
}

export default async function ConfirmEmailPage() {
  const token = (await cookies()).get(LINK_TOKEN_COOKIE)?.value;
  const link = confirmationLinkSchema.safeParse({ token });
  // Signing up again sends a new link, and a broken one doesn't say whose it is.
  if (!link.success) redirect('/sign-up');

  return (
    <ApiProvider>
      <ConfirmEmail link={link.data} />
    </ApiProvider>
  );
}
