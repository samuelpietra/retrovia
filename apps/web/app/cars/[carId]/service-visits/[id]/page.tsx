import type { Metadata } from 'next';
import { brand } from '@retrovia/shared';
import { getTranslations } from 'next-intl/server';
import { Visit } from './_components/visit';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('visit');
  return { title: `${t('title')} · ${brand.name}` };
}

export default async function VisitPage({
  params,
}: PageProps<'/cars/[carId]/service-visits/[id]'>) {
  return <Visit {...await params} />;
}
