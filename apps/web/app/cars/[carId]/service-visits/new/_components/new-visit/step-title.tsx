import type { ReactNode, RefObject } from 'react';
import type { Car } from '@retrovia/shared/schemas/car';
import type { useNewVisit } from './use-new-visit';

export type StepProps = {
  car: Car;
  visit: ReturnType<typeof useNewVisit>;
  /** Gets the focus when the step opens. */
  title: RefObject<HTMLHeadingElement | null>;
};

export function StepTitle({
  ref,
  children,
}: {
  ref?: StepProps['title'];
  children: ReactNode;
}) {
  return (
    <h2
      ref={ref}
      tabIndex={ref ? -1 : undefined}
      className="pt-6 text-step font-heavy tracking-tight outline-none"
    >
      {children}
    </h2>
  );
}
