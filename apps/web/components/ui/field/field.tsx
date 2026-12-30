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
  layout?: 'stacked' | 'inline';
  className?: string;
  children: ReactNode;
};

export function Field({
  label,
  note,
  hint,
  error,
  aside,
  layout = 'stacked',
  className,
  children,
}: FieldProps) {
  const id = useId();
  const controlId = `${id}-control`;
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = cn(error && errorId, hint && hintId) || undefined;

  return (
    <FieldContext
      value={{ controlId, labelId, describedBy, invalid: Boolean(error) }}
    >
      <div className={className}>
        <div
          className={cn(
            layout === 'inline' &&
              'flex min-h-cta items-center justify-between gap-4',
          )}
        >
          <label
            id={labelId}
            htmlFor={controlId}
            className="block pt-optical text-small font-bold"
          >
            {label}{' '}
            {note ? (
              <span className="font-medium text-muted">{note}</span>
            ) : null}
          </label>
          {children}
        </div>
        <div className="flex items-start justify-between gap-3">
          <div>
            {error ? (
              <p
                id={errorId}
                className="mt-2 text-small font-semibold text-danger"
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
