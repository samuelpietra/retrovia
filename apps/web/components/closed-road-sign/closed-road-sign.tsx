import type { Ref } from 'react';
import { cn } from '@/lib/utils';

type Drawing = {
  post: { x: number; foot: number };
  rail: { reach: number; depth: number; tops: number[] };
};

const PHONE: Drawing = {
  post: { x: 146, foot: 290 },
  rail: { reach: 150, depth: 20, tops: [226, 258] },
};
const DESKTOP: Drawing = {
  post: { x: 240, foot: 392 },
  rail: { reach: 290, depth: 26, tops: [290, 332] },
};

type ClosedRoadSignProps = {
  title: string;
  titleRef?: Ref<HTMLHeadingElement>;
};

/** A temporary sign over a barricade: the way ahead opens again later. */
export function ClosedRoadSign({ title, titleRef }: ClosedRoadSignProps) {
  return (
    <>
      <Barricade drawing={PHONE} className="gantry:hidden" />
      <Barricade drawing={DESKTOP} className="hidden gantry:block" />
      <div className="absolute start-0 top-12 -ms-39.5 h-28 w-79 rounded-overhead bg-sign-work p-1.25 text-on-sign-work gantry:top-16 gantry:-ms-79 gantry:h-34 gantry:w-158 gantry:p-2">
        <h1
          ref={titleRef}
          tabIndex={-1}
          className="flex h-full items-center justify-center rounded-control border-3 border-on-sign-work px-3 pt-optical text-center text-overhead font-heavy tracking-tight focus-visible:outline-none gantry:border-4 gantry:text-overhead-wide"
        >
          {title}
        </h1>
      </div>
    </>
  );
}

function Barricade({
  drawing: { post, rail },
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
      <path
        className="fill-gantry"
        d={`M${-post.x - 4} 100h8V${post.foot}h-8zM${post.x - 4} 100h8V${post.foot}h-8z`}
      />
      {rail.tops.map((top) => (
        <svg
          key={top}
          x={-rail.reach}
          y={top}
          width={2 * rail.reach}
          height={rail.depth}
        >
          <rect className="fill-on-solid" width="100%" height="100%" />
          <path className="fill-sign-work" d={drawStripes(rail)} />
        </svg>
      ))}
    </svg>
  );
}

/** Slanted at 45 degrees, so each stripe is as wide as the rail is deep. */
function drawStripes({ reach, depth }: Drawing['rail']) {
  const stripes = Math.ceil(reach / depth) + 1;
  return Array.from(
    { length: stripes },
    (_, i) =>
      `M${(2 * i - 1) * depth} ${depth}l${depth} ${-depth}h${depth}l${-depth} ${depth}z`,
  ).join('');
}
