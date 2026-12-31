import type { Metadata } from 'next';
import { brand } from '@retrovia/shared';
import { getTranslations } from 'next-intl/server';
import { CarList } from './_components/car-list';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('cars');
  return { title: `${t('title')} · ${brand.name}` };
}

export default function CarsPage() {
  return <CarList />;
}
