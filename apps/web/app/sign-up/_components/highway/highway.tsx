import type { ReactNode } from 'react';
import { Scene, type Motion } from '../scene';

type HighwayProps = {
  motion?: Motion;
  signs: ReactNode;
  children: ReactNode;
};

export function Highway({ motion, signs, children }: HighwayProps) {
  return (
    <div className="relative overflow-clip on-asphalt highway-scale">
      <Scene motion={motion} />
      <header>{signs}</header>
      <main className="relative mx-auto max-w-90 px-7.5 pt-81.5 pb-15 gantry:max-w-105 gantry:px-5 gantry:pt-113">
        {children}
      </main>
    </div>
  );
}
