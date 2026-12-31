'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { ConfirmationLink } from '@retrovia/shared/schemas/confirm-email';
import { useTranslations } from 'next-intl';
import { EmailSign } from '@/components/email-sign';
import { Gantry } from '@/components/gantry';
import { Highway } from '@/components/highway';
import { RoadSign } from '@/components/road-sign';
import { SendConfirmationLink } from '../send-confirmation-link';
import { Button, buttonVariants } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useApiErrorText } from '@/hooks/use-api-error-text';
import { ApiError } from '@/lib/api/api-error';
import { useConfirmEmail } from '@/lib/api/generated/client';
import { HttpStatus } from '@/lib/api/http-status';

export function ConfirmEmail({ link }: { link: ConfirmationLink }) {
  const t = useTranslations('confirmEmail');
  const linkExpired = useTranslations('linkExpired');
  const signIn = useTranslations('signIn')('title');
  const apiErrorText = useApiErrorText();
  // Stays during a new try, so the button is still there and keeps the focus.
  const [failure, setFailure] = useState<unknown>(null);
  const { mutate, data, isPending, isSuccess } = useConfirmEmail({
    mutation: { onError: setFailure },
  });
  const title = useRef<HTMLHeadingElement>(null);
  const { token } = link;
  const expired =
    failure instanceof ApiError && failure.status === HttpStatus.GONE;
  const answered = isSuccess || expired;

  function confirm() {
    mutate({ data: link });
  }

  useEffect(() => {
    mutate({ data: { token } });
  }, [mutate, token]);

  useEffect(() => {
    if (answered) title.current?.focus();
  }, [answered]);

  if (!answered) {
    return (
      <Highway signs={null}>
        <div role="status">
          {failure ? (
            <p>{apiErrorText(failure)}</p>
          ) : (
            <p className="flex items-center gap-2">
              <Spinner />
              <span className="pt-optical">{t('waiting')}</span>
            </p>
          )}
        </div>
        {failure !== null ? (
          <Button
            variant="highlight"
            className="mt-6"
            loading={isPending}
            onClick={confirm}
          >
            {t('retry')}
          </Button>
        ) : null}
      </Highway>
    );
  }

  return (
    <Highway
      motion="forward"
      signs={
        <RoadSign move="arrives">
          {expired ? (
            <EmailSign title={linkExpired('title')} titleRef={title} />
          ) : (
            <Gantry title={t('confirmed.title')} titleRef={title} />
          )}
        </RoadSign>
      }
    >
      <div className="animate-appear">
        {expired ? (
          <>
            <p>{linkExpired('text')}</p>
            <SendConfirmationLink token={token} />
          </>
        ) : (
          <>
            <p>{t('confirmed.text')}</p>
            <Link
              href={data?.signedIn ? '/cars' : '/sign-in'}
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
