import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { buttonVariants } from '@/components/ui/button';

export function ForgotPasswordLink({ blocked }: { blocked: boolean }) {
  const t = useTranslations('forgotPassword');

  return (
    <Link
      href="/forgot-password"
      inert={blocked}
      aria-disabled={blocked}
      className={buttonVariants({
        variant: 'quiet',
        className: '-mt-1 shrink-0 underline',
      })}
      // Leaving the field can show an error, which would move this away from the click.
      onMouseDown={(event) => event.preventDefault()}
    >
      <span className="pt-optical">{t('title')}</span>
    </Link>
  );
}
