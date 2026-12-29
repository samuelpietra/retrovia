import { brand } from '@retrovia/shared';
import { useTranslations } from 'next-intl';
import { Sign } from '@/components/sign';

export default function HomePage() {
  const t = useTranslations('brand');

  return (
    <>
      <Sign kind="car" title={brand.name} subtitle={t('descriptor')} />
      <main className="column py-6">
        <p>{t('tagline')}</p>
      </main>
    </>
  );
}
