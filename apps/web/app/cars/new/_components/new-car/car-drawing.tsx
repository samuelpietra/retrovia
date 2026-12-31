import { cn } from '@/lib/utils';
import type { FieldName } from './use-new-car';

// Half of the car, from the front. The other half is its mirror.
const parts = {
  make: [
    'M7 91H39C39 98 35 102 30 102H0',
    'M8 96.5H37',
    'M0 88A6.5 6.5 0 0 1 0 101',
  ],
  model: [
    'M0 10C30 10 44 12 50 17L66 60C74 64 78 72 78 86V120C78 125 75 128 71 128H0',
    'M61 61C57 71 52 77 47 81',
    'M0 84C20 84 36 84 47 81',
  ],
  yearBuilt: ['M0 18C26 18 38 19 43 23L57 57C40 61 20 62 0 62', 'M4 60L38 55'],
  modelYear: [
    'M75 82C66 80 54 84 46 90C46 97 50 101 56 101C66 101 74 98 77 94Z',
    'M55.5 92a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0',
  ],
  odometer: [
    'M54 128V146Q54 150 58 150H71Q75 150 75 146V127',
    'M59 133V145M65 133V145M70 133V145',
  ],
  fuel: [
    'M66 60C70 51 84 49 87 55C88 62 84 65 78 65L70 63',
    'M34 121H56L62 111H34Z',
  ],
} satisfies Partial<Record<FieldName, string[]>>;

const PLATE =
  'M-22.5 105H22.5A1.5 1.5 0 0 1 24 106.5V117.5A1.5 1.5 0 0 1 22.5 119H-22.5A1.5 1.5 0 0 1 -24 117.5V106.5A1.5 1.5 0 0 1 -22.5 105Z';
const PLATE_TEXT_WIDTH = 62;
const PLATE_TEXT_SIZE = 9;
const plateText = { y: 115.4, textAnchor: 'middle' } as const;

const guide = 'drawn-line stroke-1 opacity-30';
const line = 'drawn-line animate-trace stroke-2';

type CarDrawingProps = {
  /** Each field that is right traces its part of the car. */
  done: FieldName[];
  plate: string;
  className?: string;
};

export function CarDrawing({ done, plate, className }: CarDrawingProps) {
  return (
    <svg
      viewBox="-110 0 220 150"
      aria-hidden="true"
      className={cn('overflow-visible', className)}
    >
      <path d="M0 0V150" strokeDasharray="9 3 2 3" className={guide} />
      <path d="M-96 149.5H40" className="drawn-line stroke-1 opacity-60" />
      <Half paths={Object.values(parts).flat()} className={guide} dashed />
      {Object.entries(parts).map(([name, paths]) =>
        done.includes(name as FieldName) ? (
          <Half key={name} paths={paths} className={line} />
        ) : null,
      )}
      <path d={PLATE} className="fill-ground" />
      <path d={PLATE} strokeDasharray="3 3" className={guide} />
      {done.includes('plate') ? (
        <>
          <path d={PLATE} pathLength={1} className={line} />
          <text
            {...plateText}
            fontSize={Math.min(
              PLATE_TEXT_SIZE,
              PLATE_TEXT_WIDTH / plate.length,
            )}
            className="fill-ink font-bold uppercase"
          >
            {plate}
          </text>
        </>
      ) : null}
    </svg>
  );
}

type HalfProps = { paths: string[]; className: string; dashed?: boolean };

function Half({ paths, className, dashed }: HalfProps) {
  const half = paths.map((d) => (
    <path
      key={d}
      d={d}
      pathLength={dashed ? undefined : 1}
      strokeDasharray={dashed ? '3 3' : undefined}
      className={className}
    />
  ));
  return (
    <>
      <g>{half}</g>
      <g transform="scale(-1 1)">{half}</g>
    </>
  );
}
