'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useSendPassword } from '../../../../_components/account-form';
import { Journey, type Trip } from '../../../../_components/journey';
import { EmailSign } from '@/components/email-sign';
import { Gantry } from '@/components/gantry';
import { buttonVariants } from '@/components/ui/button';
import { ApiError } from '@/lib/api/api-error';
import { useSetPassword } from '@/lib/api/generated/client';
import { HttpStatus } from '@/lib/api/http-status';
import { NewPasswordForm } from '../new-password-form';

type Stop = 'choosing' | 'changed' | 'expired';

export function NewPassword({ token }: { token: string }) {
  const t = useTranslations('newPassword');
  const linkExpired = useTranslations('linkExpired');
  const signIn = useTranslations('signIn')('title');
  const queryClient = useQueryClient();
  const [trip, setTrip] = useState<Trip<Stop>>({ stop: 'choosing' });
  const [error, setError] = useState<unknown>(null);
  const setPassword = useSetPassword({
    mutation: {
      gcTime: 0,
      // Every session of the account ended, maybe the one of this browser too.
      onSuccess: () => queryClient.clear(),
    },
  });
  const driveTo = (stop: Stop) =>
    setTrip({ stop, from: { stop: 'choosing', motion: 'forward' } });
  const send = useSendPassword(setPassword, {
    onSuccess: () => driveTo('changed'),
    onError: (error) => {
      const expired =
        error instanceof ApiError && error.status === HttpStatus.GONE;
      if (expired) driveTo('expired');
      else setError(error);
    },
  });

  const content = {
    choosing: (
      <NewPasswordForm
        saving={setPassword.isPending}
        error={error}
        onEdit={() => setError(null)}
        onSubmit={({ password }) => {
          setError(null);
          send({ token, password });
        }}
      />
    ),
    changed: (
      <Outcome
        text={t('changed.text')}
        next={{ href: '/sign-in', label: signIn }}
      />
    ),
    expired: (
      <Outcome
        text={linkExpired('text')}
        next={{ href: '/forgot-password', label: t('newLink') }}
      />
    ),
  };

  return (
    <Journey
      trip={trip}
      signs={{
        choosing: (title) => <Gantry title={t('title')} titleRef={title} />,
        changed: (title) => (
          <Gantry title={t('changed.title')} titleRef={title} />
        ),
        expired: (title) => (
          <EmailSign title={linkExpired('title')} titleRef={title} />
        ),
      }}
    >
      {content[trip.stop]}
    </Journey>
  );
}

type OutcomeProps = { text: string; next: { href: string; label: string } };

function Outcome({ text, next }: OutcomeProps) {
  return (
    <>
      <p>{text}</p>
      <Link
        href={next.href}
        className={buttonVariants({ variant: 'highlight', className: 'mt-6' })}
      >
        <span className="pt-optical">{next.label}</span>
      </Link>
    </>
  );
}
