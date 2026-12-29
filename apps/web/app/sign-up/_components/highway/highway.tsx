import type { ReactNode, Ref } from 'react';
import Link from 'next/link';
import { mdiArrowDownThick, mdiArrowTopRightThick } from '@mdi/js';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';
import { Scene } from '../scene';

type HighwayProps = {
  title: string;
  titleRef?: Ref<HTMLHeadingElement>;
  /** Without an exit, the main sign takes the whole gantry. */
  exit?: { href: string; label: string };
  moving?: boolean;
  children: ReactNode;
};

// Without the empty margin of the icon, the arrow lines up with the text.
const ARROW_VIEW_BOX = '4 4 16 16';

const plate = 'absolute start-1/2 rounded-overhead p-1 text-on-solid';
const border =
  'flex h-full flex-col justify-between rounded-control border-2 border-on-solid px-3 pt-3 pb-2 gantry:px-5 gantry:pt-5 gantry:pb-3.5';

export function Highway({
  title,
  titleRef,
  exit,
  moving,
  children,
}: HighwayProps) {
  return (
    <div className="relative overflow-clip on-asphalt highway-scale">
      <Scene moving={moving} />
      <header>
        <div
          className={cn(
            plate,
            'top-12 -ms-39.5 bg-sign-guide gantry:top-16 gantry:-ms-79 gantry:h-41',
            exit ? 'h-33 w-48.5 gantry:w-93' : 'h-26 w-79 gantry:w-158',
          )}
        >
          <div className={border}>
            <h1
              ref={titleRef}
              tabIndex={-1}
              className="text-overhead font-bold tracking-tight focus-visible:outline-none gantry:text-overhead-wide gantry:whitespace-nowrap"
            >
              {title}
            </h1>
            <Icon
              path={mdiArrowDownThick}
              viewBox={ARROW_VIEW_BOX}
              className="size-7.5 gantry:size-11.5"
            />
          </div>
        </div>
        {exit && (
          <Link
            href={exit.href}
            className={cn(
              plate,
              'outline-on-sky top-16.5 ms-12.5 h-24 w-27 bg-sign-exit gantry:top-21 gantry:ms-24 gantry:h-31 gantry:w-55',
            )}
          >
            <span className={border}>
              <span className="text-section font-bold gantry:text-exit-wide">
                {exit.label}
              </span>
              <Icon
                path={mdiArrowTopRightThick}
                viewBox={ARROW_VIEW_BOX}
                className="size-7.5 gantry:size-10"
              />
            </span>
          </Link>
        )}
      </header>
      <main className="relative mx-auto max-w-90 px-7.5 pt-81.5 pb-15 gantry:max-w-105 gantry:px-5 gantry:pt-113">
        {children}
      </main>
    </div>
  );
}
