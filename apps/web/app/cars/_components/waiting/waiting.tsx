import { useTranslations } from 'next-intl';
import { Spinner } from '@/components/ui/spinner';

/** Blank at first, so a quick answer doesn't make the screen blink. */
export function Waiting() {
  const t = useTranslations('cars');

  return (
    <main className="grid min-h-dvh place-items-center">
      <p role="status" className="flex animate-appear items-center gap-2">
        <Spinner />
        <span className="pt-optical">{t('loading')}</span>
      </p>
    </main>
  );
}
