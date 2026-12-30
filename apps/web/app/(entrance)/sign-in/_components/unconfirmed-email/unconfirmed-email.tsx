import { useIsMutating } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { SendConfirmationLink } from '@/components/send-confirmation-link';
import { Button } from '@/components/ui/button';
import { EmailAddress } from '../../../_components/email-address';

type UnconfirmedEmailProps = {
  email: string;
  accountId: string;
  onLeave: () => void;
};

export function UnconfirmedEmail({
  email,
  accountId,
  onLeave,
}: UnconfirmedEmailProps) {
  const t = useTranslations('signIn.unconfirmed');
  const sending = useIsMutating() > 0;

  return (
    <>
      <p>{t('before')}</p>
      <EmailAddress email={email} />
      <p>{t('after')}</p>
      <SendConfirmationLink accountId={accountId} sentText={t('sent')} />
      <Button
        variant="quiet"
        className="mt-2 underline"
        disabled={sending}
        onClick={onLeave}
      >
        {t('other')}
      </Button>
    </>
  );
}
