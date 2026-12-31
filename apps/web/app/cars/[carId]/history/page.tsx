import type { Metadata } from 'next';
import { brand } from '@retrovia/shared';
import { getTranslations } from 'next-intl/server';
import { History } from './_components/history';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('history');
  return { title: `${t('title')} · ${brand.name}` };
}

export default async function HistoryPage({
  params,
}: PageProps<'/cars/[carId]/history'>) {
  return <History {...await params} />;
}
