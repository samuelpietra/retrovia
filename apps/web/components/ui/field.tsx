'use client';

import { createContext, useContext, useId, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

type FieldContextValue = {
  controlId: string;
  labelId: string;
  describedBy?: string;
  invalid: boolean;
};

const FieldContext = createContext<FieldContextValue | null>(null);

export function useFieldControl() {
  const field = useContext(FieldContext);
  if (!field) return {};
  return {
    id: field.controlId,
    'aria-describedby': field.describedBy,
    'aria-invalid': field.invalid || undefined,
  };
}

export function useFieldGroup() {
  const field = useContext(FieldContext);
  if (!field) return {};
  return {
    'aria-labelledby': field.labelId,
    'aria-describedby': field.describedBy,
    'aria-invalid': field.invalid || undefined,
  };
}

type FieldProps = {
  label: ReactNode;
  note?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  layout?: 'stacked' | 'inline';
  className?: string;
  children: ReactNode;
};

export function Field({
  label,
  note,
  hint,
  error,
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
            {label}
            {note && <span className="font-medium text-muted"> {note}</span>}
          </label>
          {children}
        </div>
        {error && (
          <p id={errorId} className="mt-2 text-small font-semibold text-danger">
            {error}
          </p>
        )}
        {hint && (
          <p id={hintId} className="mt-2 text-hint text-muted">
            {hint}
          </p>
        )}
      </div>
    </FieldContext>
  );
}
