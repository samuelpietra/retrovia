'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useSendPassword } from '../../../_components/account-form';
import { EmailSign } from '@/components/email-sign';
import { useEntrance } from '../../../_components/entrance';
import { Gantry } from '@/components/gantry';
import { Journey, type Trip } from '../../../_components/journey';
import { ApiError } from '@/lib/api/api-error';
import {
  useGetSession,
  useSignIn,
  type UnconfirmedEmailResponse,
} from '@/lib/api/generated/client';
import { HttpStatus } from '@/lib/api/http-status';
import { SignInForm } from '../sign-in-form';
import { UnconfirmedEmail } from '../unconfirmed-email';

function getUnconfirmedAccount(error: unknown) {
  if (!(error instanceof ApiError)) return undefined;
  if (error.status !== HttpStatus.FORBIDDEN) return undefined;
  return (error.body as Partial<UnconfirmedEmailResponse> | undefined)
    ?.accountId;
}

export function SignIn() {
  const t = useTranslations('signIn');
  const signUp = useTranslations('signUp');
  const router = useRouter();
  const queryClient = useQueryClient();
  const { email, setEmail, cameFrom } = useEntrance('signIn');
  const [trip, setTrip] = useState<Trip<'signIn' | 'signUp' | 'unconfirmed'>>({
    stop: 'signIn',
    from: cameFrom && { stop: cameFrom, motion: 'forward' },
  });
  const [error, setError] = useState<unknown>(null);
  const [accountId, setAccountId] = useState('');
  const [entering, setEntering] = useState(false);
  const signIn = useSignIn({
    mutation: {
      gcTime: 0,
      // Here, it also runs if the person leaves before the answer. What is
      // there belongs to whoever used this browser before.
      onSuccess: () => queryClient.clear(),
    },
  });
  const saving = signIn.isPending || entering;

  // Already signed in, such as in another tab.
  const { isSuccess: signedIn } = useGetSession();
  useEffect(() => {
    if (signedIn && !saving) router.replace('/');
  }, [signedIn, saving, router]);

  const send = useSendPassword(signIn, {
    onSuccess: () => {
      setEntering(true);
      setEmail('');
      router.replace('/');
    },
    onError: (error) => {
      const unconfirmed = getUnconfirmedAccount(error);
      if (!unconfirmed) return setError(error);
      setAccountId(unconfirmed);
      setTrip({
        stop: 'unconfirmed',
        from: { stop: 'signIn', motion: 'forward' },
      });
    },
  });

  return (
    <Journey
      trip={trip}
      blocked={saving}
      signs={{
        signIn: (title) => (
          <Gantry
            title={t('title')}
            titleRef={title}
            exit={{ href: '/sign-up', label: signUp('title') }}
          />
        ),
        signUp: () => (
          <Gantry
            title={signUp('title')}
            exit={{ href: '/sign-in', label: t('title') }}
          />
        ),
        unconfirmed: (title) => (
          <EmailSign title={signUp('sent.title')} titleRef={title} />
        ),
      }}
    >
      {trip.stop === 'unconfirmed' ? (
        <UnconfirmedEmail
          email={email}
          accountId={accountId}
          onLeave={() =>
            setTrip({
              stop: 'signIn',
              from: { stop: 'unconfirmed', motion: 'back' },
            })
          }
        />
      ) : (
        <SignInForm
          defaultEmail={email}
          focusEmail={trip.from?.motion === 'back'}
          saving={saving}
          error={error}
          onEdit={(email) => {
            setEmail(email);
            setError(null);
          }}
          onSubmit={(account) => {
            setEmail(account.email);
            setError(null);
            setTrip({ stop: 'signIn' });
            send(account);
          }}
        />
      )}
    </Journey>
  );
}
