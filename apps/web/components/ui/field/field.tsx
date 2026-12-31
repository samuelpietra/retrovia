'use client';

import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { FieldContext } from '../hooks/use-field';

type FieldProps = {
  label: ReactNode;
  note?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  /** Sits at the end of the line of the hint and the error. */
  aside?: ReactNode;
  /** Sits at the end of the line of the label. */
  corner?: ReactNode;
  /**
   * A cell is a box of a form drawn as a table. It never grows: its error takes
   * the place of the empty value or, when there is one, of the label.
   */
  layout?: 'stacked' | 'inline' | 'cell';
  className?: string;
  children: ReactNode;
};

export function Field({
  label,
  note,
  hint,
  error,
  aside,
  corner,
  layout = 'stacked',
  className,
  children,
}: FieldProps) {
  const id = useId();
  const controlId = `${id}-control`;
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const boxed = layout === 'cell';
  const describedBy = cn(error && errorId, hint && hintId) || undefined;

  return (
    <FieldContext
      value={{
        controlId,
        labelId,
        describedBy,
        invalid: Boolean(error),
        boxed,
      }}
    >
      <div
        className={cn(
          boxed &&
            'group/cell relative px-2.5 pt-1 -outline-offset-2 has-[input:focus]:outline-2',
          boxed && error && 'outline-2 outline-danger',
          className,
        )}
      >
        <div
          className={cn(
            layout === 'inline' &&
              'flex min-h-cta items-center justify-between gap-4',
          )}
        >
          <div className="flex items-baseline justify-between gap-3">
            <label
              id={labelId}
              htmlFor={controlId}
              className={cn(
                'block pt-optical',
                boxed ? 'text-hint font-semibold' : 'text-small font-bold',
              )}
            >
              {label}{' '}
              {note ? (
                <span className="font-medium text-muted">{note}</span>
              ) : null}
            </label>
            {corner}
          </div>
          {children}
        </div>
        <div className="flex items-start justify-between gap-3">
          <div>
            {error ? (
              <p
                id={errorId}
                className={cn(
                  'font-semibold text-danger',
                  boxed
                    ? 'pointer-events-none absolute inset-x-2.5 top-1 bg-ground pt-optical text-hint group-has-placeholder-shown/cell:top-8.5 group-has-placeholder-shown/cell:text-small'
                    : 'mt-2 text-small',
                )}
              >
                {error}
              </p>
            ) : null}
            {hint ? (
              <p id={hintId} className="mt-2 text-hint text-muted">
                {hint}
              </p>
            ) : null}
          </div>
          {aside}
        </div>
      </div>
    </FieldContext>
  );
}
