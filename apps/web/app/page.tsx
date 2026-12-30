import { brand } from '@retrovia/shared';
import { useTranslations } from 'next-intl';
import { ApiProvider } from '@/components/api-provider';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Sign } from '@/components/sign';
import { SignOut } from '@/components/sign-out';

export default function HomePage() {
  const t = useTranslations('brand');

  return (
    <>
      <Sign kind="car" title={brand.name} subtitle={t('descriptor')} />
      <main className="column grid gap-8 py-6">
        <p>{t('tagline')}</p>
        <LanguageSwitcher />
        <ApiProvider>
          <SignOut />
        </ApiProvider>
      </main>
    </>
  );
}
