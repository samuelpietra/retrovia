'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { SignUp as Account } from '@retrovia/shared/schemas/sign-up';
import { EmailSign } from '@/components/email-sign';
import { Gantry } from '@/components/gantry';
import { Highway } from '@/components/highway';
import { RoadSign } from '@/components/road-sign';
import { useSignUp } from '@/lib/api/generated/client';
import { CheckEmail } from '../check-email';
import { SignUpForm } from '../sign-up-form';

export function SignUp() {
  const t = useTranslations('signUp');
  const [email, setEmail] = useState('');
  const [trip, setTrip] = useState<'forward' | 'back'>();
  const [error, setError] = useState<unknown>(null);
  const signUp = useSignUp({ mutation: { gcTime: 0 } });
  const sending = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);
  const sent = trip === 'forward';
  const gantryMove = trip && (sent ? 'passes' : 'returns');
  const emailSignMove = sent ? 'arrives' : 'recedes';

  // The button that had the focus is gone.
  useEffect(() => {
    if (sent) title.current?.focus();
  }, [sent]);

  function submit(account: Account) {
    if (sending.current) return;
    sending.current = true;
    setEmail(account.email);
    setError(null);
    setTrip(undefined);
    signUp.mutate(
      { data: account },
      {
        onSuccess: () => setTrip('forward'),
        onError: setError,
        onSettled: () => {
          sending.current = false;
          // React Query would keep the password in memory with the finished request.
          signUp.reset();
        },
      },
    );
  }

  return (
    <Highway
      motion={trip}
      signs={
        <>
          <RoadSign move={gantryMove} blocked={signUp.isPending}>
            <Gantry
              title={t('title')}
              exit={{ href: '/sign-in', label: t('signIn') }}
            />
          </RoadSign>
          {trip && (
            <RoadSign move={emailSignMove}>
              <EmailSign title={t('sent.title')} titleRef={title} />
            </RoadSign>
          )}
        </>
      }
    >
      {/* A new element for each side of the trip, so both fade in. */}
      <div key={String(sent)} className={trip && 'animate-appear'}>
        {sent ? (
          <CheckEmail email={email} onChangeEmail={() => setTrip('back')} />
        ) : (
          <SignUpForm
            defaultEmail={email}
            saving={signUp.isPending}
            error={error}
            onSubmit={submit}
          />
        )}
      </div>
    </Highway>
  );
}
