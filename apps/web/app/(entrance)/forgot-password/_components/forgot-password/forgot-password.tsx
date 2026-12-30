'use client';

import { useState } from 'react';
import { PASSWORD_LINK_MINUTES } from '@retrovia/shared/schemas/new-password';
import { useTranslations } from 'next-intl';
import { CheckEmail } from '../../../_components/check-email';
import { type Screen, useEntrance } from '../../../_components/entrance';
import { entranceSigns } from '../../../_components/entrance-sign';
import { Journey, type Trip } from '../../../_components/journey';
import { EmailSign } from '@/components/email-sign';
import { useSendPasswordLink } from '@/lib/api/generated/client';
import { ForgotPasswordForm } from '../forgot-password-form';

export function ForgotPassword() {
  const t = useTranslations('forgotPassword.sent');
  const { email, setEmail, cameFrom } = useEntrance('forgotPassword');
  const [trip, setTrip] = useState<Trip<Screen | 'sent'>>({
    stop: 'forgotPassword',
    from: cameFrom && { stop: cameFrom, motion: 'forward' },
  });
  const { mutate, isPending, error, reset } = useSendPasswordLink();

  return (
    <Journey
      trip={trip}
      blocked={isPending}
      signs={{
        ...entranceSigns,
        sent: (title) => <EmailSign title={t('title')} titleRef={title} />,
      }}
    >
      {trip.stop === 'sent' ? (
        <CheckEmail
          sentTo={t('to')}
          email={email}
          next={t('next', { minutes: PASSWORD_LINK_MINUTES })}
          onChangeEmail={() =>
            setTrip({
              stop: 'forgotPassword',
              from: { stop: 'sent', motion: 'back' },
            })
          }
        />
      ) : (
        <ForgotPasswordForm
          defaultEmail={email}
          focusEmail={trip.from?.motion === 'back'}
          saving={isPending}
          error={error}
          onEdit={(email) => {
            setEmail(email);
            reset();
          }}
          onSubmit={(data) => {
            setEmail(data.email);
            setTrip({ stop: 'forgotPassword' });
            mutate(
              { data },
              {
                onSuccess: () =>
                  setTrip({
                    stop: 'sent',
                    from: { stop: 'forgotPassword', motion: 'forward' },
                  }),
              },
            );
          }}
        />
      )}
    </Journey>
  );
}
