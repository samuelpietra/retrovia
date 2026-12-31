import type { Metadata } from 'next';
import { brand } from '@retrovia/shared';
import { getTranslations } from 'next-intl/server';
import { NewCar } from './_components/new-car';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('newCar');
  return { title: `${t('title')} · ${brand.name}` };
}

export default function NewCarPage() {
  return <NewCar />;
}
