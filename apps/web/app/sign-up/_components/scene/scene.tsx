import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

type Drawing = {
  horizon: number;
  /** How much the road widens on each side for every pixel down. */
  slope: number;
  sun: { y: number; radius: number };
  dash: { gap: number; count: number };
};

const PHONE: Drawing = {
  horizon: 234,
  slope: 2.2,
  sun: { y: 214, radius: 27 },
  dash: { gap: 20, count: 4 },
};

const DESKTOP: Drawing = {
  horizon: 300,
  slope: 1.9,
  sun: { y: 282, radius: 48 },
  dash: { gap: 26, count: 4 },
};

// Zero is the middle of the road, so a wider window only shows more landscape.
const HALF_WIDTH = 2600;
const HEIGHT = 2400;

const ROAD_HALF_WIDTH = 12;
// As many as the longest move in globals.css needs.
const WAITING_DASHES = 7;

const DASHES = {
  /** While a request is on its way, for as long as it takes. */
  waiting: 'animate-road',
  forward: 'animate-drive',
  back: 'animate-back-up',
};

export type Motion = keyof typeof DASHES;

export function Scene({ motion }: { motion?: Motion }) {
  // Not `display: none`: an animation starts over when its element comes back from it.
  return (
    <>
      <Landscape drawing={PHONE} motion={motion} className="gantry:invisible" />
      <Landscape
        drawing={DESKTOP}
        motion={motion}
        className="invisible gantry:visible"
      />
    </>
  );
}

function Landscape({
  drawing: { horizon, slope, sun, dash },
  motion,
  className,
}: {
  drawing: Drawing;
  motion?: Motion;
  className: string;
}) {
  const w = HALF_WIDTH;
  const roadEnd = ROAD_HALF_WIDTH + slope * (HEIGHT - horizon);
  const lineOuter = roadEnd * 0.98;
  const lineInner = roadEnd * 0.93;
  const dashesHeight = dash.gap * dash.count;

  return (
    <svg
      viewBox={`${-w} 0 ${2 * w} ${HEIGHT}`}
      aria-hidden="true"
      className={cn(
        'absolute start-1/2 top-0 -ms-650 h-600 w-1300 max-w-none',
        className,
      )}
    >
      <path className="fill-sky" d={`M${-w} 0H${w}V${horizon + 20}H${-w}z`} />
      <circle className="fill-sun" cy={sun.y} r={sun.radius} />
      <path className="fill-hill-far" d={drawFarHills(horizon)} />
      <path className="fill-hill-near" d={drawNearHills(horizon)} />
      <path
        className="fill-asphalt"
        d={`M${-ROAD_HALF_WIDTH} ${horizon}H${ROAD_HALF_WIDTH}L${roadEnd} ${HEIGHT}H${-roadEnd}z`}
      />
      <path
        className="fill-on-solid"
        d={`M-10 ${horizon}h1.5L${-lineInner} ${HEIGHT}H${-lineOuter}zM10 ${horizon}h-1.5L${lineInner} ${HEIGHT}H${lineOuter}z`}
      />
      <svg x="-2" y={horizon + 3} width="4" height={dashesHeight}>
        {/* These dashes wait above the window, to come in when the road moves. */}
        <path
          key={motion}
          className={cn('stroke-on-solid', motion && DASHES[motion])}
          style={{ '--dash-gap': `${dash.gap}px` } as CSSProperties}
          d={`M2 ${-dash.gap * WAITING_DASHES}V${dashesHeight}`}
          strokeWidth="4"
          strokeDasharray={`${dash.gap * 0.55} ${dash.gap * 0.45}`}
        />
      </svg>
    </svg>
  );
}

function drawFarHills(horizon: number) {
  const w = HALF_WIDTH;
  const y = (above: number) => horizon - above;
  return `M${-w} ${y(20)}C-2200 ${y(90)} -1900 ${y(-10)} -1500 ${y(50)}S-900 ${y(110)} -620 ${y(46)}S-180 ${y(58)} -110 ${y(34)}S60 ${y(6)} 130 ${y(38)}S420 ${y(96)} 700 ${y(40)}S1300 ${y(120)} 1700 ${y(40)}S2300 ${y(80)} ${w} ${y(30)}V${y(-60)}H${-w}z`;
}

function drawNearHills(horizon: number) {
  const w = HALF_WIDTH;
  const y = (above: number) => horizon - above;
  return `M${-w} ${y(12)}C-1400 ${y(34)} -600 ${y(-1)} 0 ${y(3)}S1300 ${y(36)} ${w} ${y(14)}V${HEIGHT}H${-w}z`;
}
