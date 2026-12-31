'use client';

import { createContext, useContext } from 'react';

type FieldContextValue = {
  controlId: string;
  labelId: string;
  describedBy?: string;
  invalid: boolean;
  boxed: boolean;
};

export const FieldContext = createContext<FieldContextValue | null>(null);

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

/** If the field draws the edge of the control. */
export function useBoxed() {
  return useContext(FieldContext)?.boxed ?? false;
}
