import { useTranslations } from 'next-intl';
import { CONFIRMATION_LINK_HOURS } from '@retrovia/shared/schemas/confirm-email';
import { Button } from '@/components/ui/button';

type CheckEmailProps = { email: string; onChangeEmail: () => void };

export function CheckEmail({ email, onChangeEmail }: CheckEmailProps) {
  const t = useTranslations('signUp.sent');
  const domainStart = email.lastIndexOf('@') + 1;

  return (
    <>
      <p>{t('to')}</p>
      <p className="pb-3 text-section font-heavy">
        {email.slice(0, domainStart)}
        <wbr />
        {email.slice(domainStart)}
      </p>
      <p>{t('next', { hours: CONFIRMATION_LINK_HOURS })}</p>
      <Button
        variant="quiet"
        className="mt-2 underline"
        onClick={onChangeEmail}
      >
        {t('change')}
      </Button>
    </>
  );
}
