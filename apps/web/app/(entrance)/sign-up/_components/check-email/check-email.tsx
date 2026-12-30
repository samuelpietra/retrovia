import { useTranslations } from 'next-intl';
import { CONFIRMATION_LINK_HOURS } from '@retrovia/shared/schemas/confirm-email';
import { Button } from '@/components/ui/button';
import { EmailAddress } from '../../../_components/email-address';

type CheckEmailProps = { email: string; onChangeEmail: () => void };

export function CheckEmail({ email, onChangeEmail }: CheckEmailProps) {
  const t = useTranslations('signUp.sent');

  return (
    <>
      <p>{t('to')}</p>
      <EmailAddress email={email} />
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
