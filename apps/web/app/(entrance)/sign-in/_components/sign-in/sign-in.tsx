'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useSendPassword } from '../../../_components/account-form';
import { useEntrance } from '../../../_components/entrance';
import { EntranceSign } from '../../../_components/entrance-sign';
import { Journey } from '../../../_components/journey';
import { useGetSession, useSignIn } from '@/lib/api/generated/client';
import { SignInForm } from '../sign-in-form';

export function SignIn() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { email, setEmail, cameFrom } = useEntrance('signIn');
  const [error, setError] = useState<unknown>(null);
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
    onError: setError,
  });

  return (
    <Journey
      trip={{
        stop: 'signIn',
        from: cameFrom && { stop: cameFrom, motion: 'forward' },
      }}
      blocked={saving}
      signs={{
        signIn: (title) => <EntranceSign name="signIn" titleRef={title} />,
        signUp: () => <EntranceSign name="signUp" />,
      }}
    >
      <SignInForm
        defaultEmail={email}
        saving={saving}
        error={error}
        onEdit={(email) => {
          setEmail(email);
          setError(null);
        }}
        onSubmit={(account) => {
          setEmail(account.email);
          setError(null);
          send(account);
        }}
      />
    </Journey>
  );
}
