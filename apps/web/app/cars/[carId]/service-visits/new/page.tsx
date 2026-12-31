import type { Metadata } from 'next';
import { brand } from '@retrovia/shared';
import { getTranslations } from 'next-intl/server';
import { NewVisit } from './_components/new-visit';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('newVisit');
  return { title: `${t('open')} · ${brand.name}` };
}

export default async function NewVisitPage({
  params,
}: PageProps<'/cars/[carId]/service-visits/new'>) {
  return <NewVisit {...await params} />;
}
