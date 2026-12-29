'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useSignUp, type SignUpDto } from '@/lib/api/generated/client';
import { CheckEmail } from '../check-email';
import { Highway } from '../highway';
import { SignUpForm, type PasswordLimits } from '../sign-up-form';

export function SignUp({ passwordLimits }: { passwordLimits: PasswordLimits }) {
  const t = useTranslations('signUp');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const signUp = useSignUp({ mutation: { gcTime: 0 } });
  const sending = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);

  // The button that had the focus is gone.
  useEffect(() => {
    if (sent) title.current?.focus();
  }, [sent]);

  function submit(account: SignUpDto) {
    if (sending.current) return;
    sending.current = true;
    setEmail(account.email);
    setError(null);
    signUp.mutate(
      { data: account },
      {
        onSuccess: () => setSent(true),
        onError: setError,
        onSettled: () => {
          sending.current = false;
          // React Query would keep the password in memory with the finished request.
          signUp.reset();
        },
      },
    );
  }

  if (sent) {
    return (
      <Highway title={t('sent.title')} titleRef={title}>
        <CheckEmail email={email} onChangeEmail={() => setSent(false)} />
      </Highway>
    );
  }

  return (
    <Highway
      title={t('title')}
      titleRef={title}
      exit={{ href: '/sign-in', label: t('signIn') }}
      moving={signUp.isPending}
    >
      <SignUpForm
        defaultEmail={email}
        passwordLimits={passwordLimits}
        saving={signUp.isPending}
        error={error}
        onSubmit={submit}
      />
    </Highway>
  );
}
