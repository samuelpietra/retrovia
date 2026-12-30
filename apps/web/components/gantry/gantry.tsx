import type { Ref } from 'react';
import Link from 'next/link';
import { mdiArrowDownThick, mdiArrowTopRightThick } from '@mdi/js';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

type Drawing = { top: number; foot: number; reach: number };

const PHONE: Drawing = { top: 26, foot: 302, reach: 167 };
const DESKTOP: Drawing = { top: 34, foot: 392, reach: 346 };

const TRUSS_DEPTH = 18;

// Without the empty margin of the icon, the arrow lines up with the text.
const ARROW_VIEW_BOX = '4 4 16 16';

const plate = 'rounded-overhead p-1 text-on-solid';
const border =
  'flex h-full flex-col justify-between rounded-control border-2 border-on-solid px-3 pt-3 pb-2 gantry:px-5 gantry:pt-5 gantry:pb-3.5';

type GantryProps = {
  title: string;
  titleRef?: Ref<HTMLHeadingElement>;
  exit?: { href: string; label: string };
};

/** The green sign says where the person is, and the blue one, if any, is the way out. */
export function Gantry({ title, titleRef, exit }: GantryProps) {
  return (
    <>
      <Structure drawing={PHONE} className="gantry:hidden" />
      <Structure drawing={DESKTOP} className="hidden gantry:block" />
      <div className="absolute start-0 top-12 -ms-39.5 flex w-79 items-start gap-3.5 gantry:top-16 gantry:-ms-79 gantry:w-158 gantry:gap-6">
        <div className={cn(plate, 'h-33 flex-1 bg-sign-guide gantry:h-41')}>
          <div className={border}>
            <h1
              ref={titleRef}
              tabIndex={-1}
              className="text-overhead focus-visible:outline-none font-bold tracking-tight gantry:text-overhead-wide gantry:whitespace-nowrap"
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
        {exit ? (
          <Link
            href={exit.href}
            className={cn(
              plate,
              'outline-on-sky mt-4.5 h-24 min-w-27 bg-sign-exit gantry:mt-5 gantry:h-31 gantry:min-w-fit gantry:basis-55',
            )}
          >
            <span className={border}>
              <span className="text-section font-bold whitespace-nowrap gantry:text-exit-wide">
                {exit.label}
              </span>
              <Icon
                path={mdiArrowTopRightThick}
                viewBox={ARROW_VIEW_BOX}
                className="size-7.5 gantry:size-10"
              />
            </span>
          </Link>
        ) : null}
      </div>
    </>
  );
}

function Structure({
  drawing,
  className,
}: {
  drawing: Drawing;
  className: string;
}) {
  return (
    <svg
      viewBox="-400 0 800 400"
      aria-hidden="true"
      className={cn(
        'absolute -start-100 top-0 h-100 w-200 max-w-none',
        className,
      )}
    >
      <path className="fill-gantry" d={drawPosts(drawing)} />
      <path
        className="fill-none stroke-gantry stroke-3"
        d={drawTruss(drawing)}
      />
    </svg>
  );
}

function drawPosts({ top, foot, reach }: Drawing) {
  const post = (x: number) => `M${x} ${top + 14}h9V${foot}h-9z`;
  return post(-reach - 4) + post(reach - 5);
}

function drawTruss({ top, reach }: Drawing) {
  const bar = (y: number) => `M${-reach - 4} ${y}H${reach + 4}`;
  const pieces = Math.floor((2 * reach) / TRUSS_DEPTH);
  const zigzag = Array.from(
    { length: pieces },
    (_, i) => `l${TRUSS_DEPTH} ${i % 2 === 0 ? TRUSS_DEPTH : -TRUSS_DEPTH}`,
  ).join('');
  return `${bar(top)}${bar(top + TRUSS_DEPTH)}M${-reach} ${top}${zigzag}`;
}
