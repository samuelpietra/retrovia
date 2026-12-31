'use client';

import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { useFieldGroup } from '../hooks/use-field';

/** Several answers to one question. For only one, use RadioGroup. */
export function CheckboxGroup({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      role="group"
      className={cn('mt-2 grid grid-cols-2 gap-2', className)}
      {...useFieldGroup()}
      {...props}
    />
  );
}

type CheckboxProps = Omit<ComponentProps<'input'>, 'onChange'> & {
  onCheckedChange: (checked: boolean) => void;
};

export function Checkbox({
  className,
  children,
  onCheckedChange,
  ...props
}: CheckboxProps) {
  return (
    <label
      className={cn(
        'relative grid min-h-touch cursor-pointer place-items-center rounded-control bg-fill px-1.5 pt-optical text-center text-small font-semibold transition-colors hover:bg-rule',
        'outline-offset-2 outline-ink has-focus-visible:outline-3 has-checked:bg-ink has-checked:text-ground has-disabled:opacity-50',
        className,
      )}
    >
      <input
        type="checkbox"
        className="absolute inset-0 cursor-pointer opacity-0"
        onChange={({ target }) => onCheckedChange(target.checked)}
        {...props}
      />
      {children}
    </label>
  );
}
