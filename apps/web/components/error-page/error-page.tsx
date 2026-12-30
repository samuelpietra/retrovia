'use client';

import { useEffect, useRef, useTransition } from 'react';
import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ClosedRoadSign } from '@/components/closed-road-sign';
import { Highway } from '@/components/highway';
import { RoadSign } from '@/components/road-sign';
import { Button } from '@/components/ui/button';

export function ErrorPage({ retry }: { retry: () => void }) {
  const t = useTranslations('errorPage');
  const [retrying, startRetry] = useTransition();
  const { reset } = useQueryErrorResetBoundary();
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => title.current?.focus(), []);

  function tryAgain() {
    startRetry(() => {
      // Without it, React Query keeps the failed answer instead of asking again.
      reset();
      retry();
    });
  }

  return (
    <Highway
      signs={
        <RoadSign>
          <ClosedRoadSign title={t('title')} titleRef={title} />
        </RoadSign>
      }
    >
      <p>{t('text')}</p>
      <Button
        variant="highlight"
        className="mt-6"
        loading={retrying}
        onClick={tryAgain}
      >
        {t(retrying ? 'retrying' : 'retry')}
      </Button>
    </Highway>
  );
}
