'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useSignUp } from '@/lib/api/generated/client';
import { CheckEmail } from '../check-email';
import { Highway } from '../highway';
import { SignUpForm, type PasswordLimits } from '../sign-up-form';

export function SignUp({ passwordLimits }: { passwordLimits: PasswordLimits }) {
  const t = useTranslations('signUp');
  const [email, setEmail] = useState('');
  const signUp = useSignUp();
  const title = useRef<HTMLHeadingElement>(null);
  const sent = signUp.isSuccess;

  // The button that had the focus is gone.
  useEffect(() => {
    if (sent) title.current?.focus();
  }, [sent]);

  if (sent) {
    return (
      <Highway title={t('sent.title')} titleRef={title}>
        <CheckEmail email={email} onChangeEmail={signUp.reset} />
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
        email={email}
        onEmailChange={setEmail}
        passwordLimits={passwordLimits}
        saving={signUp.isPending}
        error={signUp.error}
        onSubmit={(data) => signUp.mutate({ data })}
      />
    </Highway>
  );
}
