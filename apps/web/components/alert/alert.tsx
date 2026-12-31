'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { mdiAlert, mdiCheck, mdiChevronRight } from '@mdi/js';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

const kinds = {
  good: { icon: mdiCheck, className: 'bg-good text-on-good' },
  warning: { icon: mdiAlert, className: 'bg-warning text-on-warning' },
};

type AlertProps = {
  kind: keyof typeof kinds;
  text: string;
  detail?: string;
  /** Where a tap leads. */
  href?: string;
  /** Goes away after this long, except while someone points at it. */
  timeout?: { ms: number; onEnd: () => void };
};

/** Goes right under the sign, inside an element with `role="status"` that is always there. */
export function Alert({ kind, text, detail, href, timeout }: AlertProps) {
  const [isHeld, setIsHeld] = useState(false);
  const left = useRef(timeout?.ms ?? 0);
  const end = useRef(timeout?.onEnd);
  useEffect(() => {
    end.current = timeout?.onEnd;
  });

  const expires = Boolean(timeout);
  useEffect(() => {
    if (!expires || isHeld) return;
    const start = Date.now();
    const timer = setTimeout(() => end.current?.(), left.current);
    return () => {
      clearTimeout(timer);
      left.current -= Date.now() - start;
    };
  }, [expires, isHeld]);

  const { icon, className } = kinds[kind];
  const content = (
    <>
      <Icon path={icon} className="size-5.5" />
      <span className="grow pt-optical">
        <span className={cn('block', detail && 'text-body font-bold')}>
          {text}
        </span>
        {detail ? (
          <span className="block text-hint font-medium">{detail}</span>
        ) : null}
      </span>
    </>
  );
  const line = 'column flex min-h-touch items-center gap-3 py-2.5';

  return (
    <div
      className={cn('relative text-small font-semibold', className)}
      onPointerEnter={() => setIsHeld(true)}
      onPointerLeave={() => setIsHeld(false)}
      onFocus={() => setIsHeld(true)}
      onBlur={() => setIsHeld(false)}
    >
      {href ? (
        <Link href={href} className={line}>
          {content}
          <Icon path={mdiChevronRight} className="rtl:-scale-x-100" />
        </Link>
      ) : (
        <div className={line}>{content}</div>
      )}
      {timeout ? (
        <div
          aria-hidden="true"
          style={{
            animationDuration: `${timeout.ms}ms`,
            animationPlayState: isHeld ? 'paused' : 'running',
          }}
          className="absolute inset-x-0 bottom-0 h-0.75 origin-left animate-run-out bg-current motion-reduce:hidden rtl:origin-right"
        />
      ) : null}
    </div>
  );
}
