import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { EmailAddress } from './email-address';

type CheckEmailProps = {
  sentTo: string;
  email: string;
  next: string;
  onChangeEmail: () => void;
};

export function CheckEmail({
  sentTo,
  email,
  next,
  onChangeEmail,
}: CheckEmailProps) {
  const t = useTranslations('checkEmail');

  return (
    <>
      <p>{sentTo}</p>
      <EmailAddress email={email} />
      <p>{next}</p>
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
