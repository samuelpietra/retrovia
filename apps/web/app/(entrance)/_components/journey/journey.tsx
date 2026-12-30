'use client';

import { useEffect, useRef, type ReactNode, type Ref } from 'react';
import { Highway } from '@/components/highway';
import { RoadSign } from '@/components/road-sign';
import type { Motion } from '@/components/scene';

export type Trip<Stop extends string> = {
  stop: Stop;
  /** Where the person was before. Without it, nothing moves. */
  from?: { stop: Stop; motion: Motion };
};

type JourneyProps<Stop extends string> = {
  trip: Trip<Stop>;
  signs: Record<Stop, (title?: Ref<HTMLHeadingElement>) => ReactNode>;
  blocked?: boolean;
  children: ReactNode;
};

/** The car drives from one sign to the next, and the content changes with them. */
export function Journey<Stop extends string>({
  trip: { stop, from },
  signs,
  blocked,
  children,
}: JourneyProps<Stop>) {
  const title = useRef<HTMLHeadingElement>(null);
  const forward = from?.motion === 'forward';

  // What had the focus is gone.
  useEffect(() => {
    if (forward) title.current?.focus();
  }, [forward, stop]);

  return (
    <Highway
      motion={from?.motion}
      signs={
        <>
          {from ? (
            <RoadSign move={forward ? 'passes' : 'recedes'}>
              {signs[from.stop]()}
            </RoadSign>
          ) : null}
          <RoadSign
            move={from && (forward ? 'arrives' : 'returns')}
            blocked={blocked}
          >
            {signs[stop](title)}
          </RoadSign>
        </>
      }
    >
      {/* A new element for each stop, so it fades in. */}
      <div key={stop} className={from && 'animate-appear'}>
        {children}
      </div>
    </Highway>
  );
}
