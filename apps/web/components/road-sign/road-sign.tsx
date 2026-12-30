import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const MOVES = {
  /** Grows and goes over the car. */
  passes: 'invisible animate-pass',
  /** Comes back from behind, as the car backs up. */
  returns: 'animate-return',
  /** Grows from the end of the road until it is in front of the person. */
  arrives: 'animate-arrive',
  /** Shrinks until it is gone at the end of the road. */
  recedes: 'invisible animate-recede',
};

type Move = keyof typeof MOVES;

const LEAVING: (Move | undefined)[] = ['passes', 'recedes'];

type RoadSignProps = {
  move?: Move;
  blocked?: boolean;
  children: ReactNode;
};

/** Everything inside is placed from the middle of the road. */
export function RoadSign({ move, blocked, children }: RoadSignProps) {
  const leaving = LEAVING.includes(move);

  return (
    <div
      // A new element starts its animation from the beginning.
      key={move}
      inert={leaving || blocked}
      aria-hidden={leaving}
      className={cn(
        'absolute start-1/2 top-0 origin-horizon',
        move && MOVES[move],
      )}
    >
      {children}
    </div>
  );
}
