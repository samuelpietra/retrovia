'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import type { ConfirmEmail as ConfirmationLink } from '@retrovia/shared/schemas/confirm-email';
import { useTranslations } from 'next-intl';
import { EmailSign } from '@/components/email-sign';
import { Gantry } from '@/components/gantry';
import { Highway } from '@/components/highway';
import { RoadSign } from '@/components/road-sign';
import { Button, buttonVariants } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useApiErrorText } from '@/hooks/use-api-error-text';
import { ApiError } from '@/lib/api/api-error';
import { useConfirmEmail } from '@/lib/api/generated/client';
import { HttpStatus } from '@/lib/api/http-status';
import { ExpiredLink } from '../expired-link';

export function ConfirmEmail({ link }: { link: ConfirmationLink }) {
  const t = useTranslations('confirmEmail');
  const signIn = useTranslations('signUp')('signIn');
  const apiErrorText = useApiErrorText();
  const { mutate, isSuccess, error } = useConfirmEmail();
  const title = useRef<HTMLHeadingElement>(null);
  const { accountId, token } = link;
  const expired = error instanceof ApiError && error.status === HttpStatus.GONE;
  const answered = isSuccess || expired;

  function confirm() {
    mutate({ data: link });
  }

  useEffect(() => {
    mutate({ data: { accountId, token } });
  }, [mutate, accountId, token]);

  useEffect(() => {
    if (answered) title.current?.focus();
  }, [answered]);

  if (!answered) {
    return (
      <Highway signs={null}>
        <div role="status">
          {error ? (
            <p>{apiErrorText(error)}</p>
          ) : (
            <p className="flex items-center gap-2">
              <Spinner />
              <span className="pt-optical">{t('waiting')}</span>
            </p>
          )}
        </div>
        {error && (
          <Button variant="highlight" className="mt-6" onClick={confirm}>
            {t('retry')}
          </Button>
        )}
      </Highway>
    );
  }

  return (
    <Highway
      motion="forward"
      signs={
        <RoadSign move="arrives">
          {expired ? (
            <EmailSign title={t('expired.title')} titleRef={title} />
          ) : (
            <Gantry title={t('confirmed.title')} titleRef={title} />
          )}
        </RoadSign>
      }
    >
      <div className="animate-appear">
        {expired ? (
          <ExpiredLink accountId={accountId} />
        ) : (
          <>
            <p>{t('confirmed.text')}</p>
            <Link
              href="/sign-in"
              className={buttonVariants({
                variant: 'highlight',
                className: 'mt-6',
              })}
            >
              <span className="pt-optical">{signIn}</span>
            </Link>
          </>
        )}
      </div>
    </Highway>
  );
}
