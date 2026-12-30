'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useSendPassword } from '../../../_components/account-form';
import { EmailSign } from '@/components/email-sign';
import { useEntrance } from '../../../_components/entrance';
import { EntranceSign } from '../../../_components/entrance-sign';
import { Journey, type Trip } from '../../../_components/journey';
import { useSignUp } from '@/lib/api/generated/client';
import { CheckEmail } from '../check-email';
import { SignUpForm } from '../sign-up-form';

export function SignUp() {
  const t = useTranslations('signUp.sent');
  const { email, setEmail, cameFrom } = useEntrance('signUp');
  const [trip, setTrip] = useState<Trip<'signIn' | 'signUp' | 'sent'>>({
    stop: 'signUp',
    from: cameFrom && { stop: cameFrom, motion: 'forward' },
  });
  const [error, setError] = useState<unknown>(null);
  const signUp = useSignUp({ mutation: { gcTime: 0 } });
  const send = useSendPassword(signUp, {
    onSuccess: () =>
      setTrip({ stop: 'sent', from: { stop: 'signUp', motion: 'forward' } }),
    onError: setError,
  });

  return (
    <Journey
      trip={trip}
      blocked={signUp.isPending}
      signs={{
        signIn: () => <EntranceSign name="signIn" />,
        signUp: (title) => <EntranceSign name="signUp" titleRef={title} />,
        sent: (title) => <EmailSign title={t('title')} titleRef={title} />,
      }}
    >
      {trip.stop === 'sent' ? (
        <CheckEmail
          email={email}
          onChangeEmail={() =>
            setTrip({ stop: 'signUp', from: { stop: 'sent', motion: 'back' } })
          }
        />
      ) : (
        <SignUpForm
          defaultEmail={email}
          focusEmail={trip.from?.motion === 'back'}
          saving={signUp.isPending}
          error={error}
          onEdit={setEmail}
          onSubmit={(account) => {
            setEmail(account.email);
            setError(null);
            setTrip({ stop: 'signUp' });
            send(account);
          }}
        />
      )}
    </Journey>
  );
}
