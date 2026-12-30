import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { brand } from '@retrovia/shared';
import { confirmEmailSchema } from '@retrovia/shared/schemas/confirm-email';
import { getTranslations } from 'next-intl/server';
import { ApiProvider } from '@/components/api-provider';
import { ConfirmEmail } from './_components/confirm-email';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('signUp.sent');
  return { title: `${t('title')} · ${brand.name}` };
}

export default async function ConfirmEmailPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { account, token } = await searchParams;
  const link = confirmEmailSchema.safeParse({ accountId: account, token });
  // Signing up again sends a new link, and a broken one doesn't say whose it is.
  if (!link.success) redirect('/sign-up');

  return (
    <ApiProvider>
      <ConfirmEmail link={link.data} />
    </ApiProvider>
  );
}
