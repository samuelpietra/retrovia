import type { ReactNode } from 'react';
import { Workshop } from './workshop';

/** The board, its clip and the sheet of graph paper. */
export function Clipboard({ children }: { children: ReactNode }) {
  return (
    <div className="flex bg-desk highway-scale sm:items-center sm:justify-center sm:px-6 sm:py-8">
      <Workshop />
      <div className="relative flex w-full bg-clipboard px-2.25 pt-6.5 pb-2.25 sm:max-w-140 sm:rounded-overhead sm:px-3.5 sm:pt-8.5 sm:pb-3.5">
        <svg
          viewBox="0 0 132 40"
          aria-hidden="true"
          className="absolute inset-x-0 top-1.5 z-10 mx-auto w-33 sm:-top-1.5 sm:w-42.5"
        >
          <path
            className="fill-clip"
            d="M48 12a18 12 0 0 1 36 0h30a8 8 0 0 1 8 8v12a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6V20a8 8 0 0 1 8-8z"
          />
          <path
            className="fill-clip-shade"
            d="M10 29h112v3a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z"
          />
          <circle className="fill-clip-shade" cx="66" cy="13" r="5" />
        </svg>
        <div className="relative w-full overflow-clip on-blueprint">
          <GraphPaper />
          <div className="relative">{children}</div>
        </div>
      </div>
    </div>
  );
}

const square = { width: 16, height: 16, patternUnits: 'userSpaceOnUse' };

function GraphPaper() {
  return (
    <svg aria-hidden="true" className="absolute size-full">
      <pattern id="graph-paper" {...square}>
        <path d="M0 .5H16M.5 0V16" className="stroke-ink/7" />
      </pattern>
      <rect width="100%" height="100%" fill="url(#graph-paper)" />
    </svg>
  );
}
