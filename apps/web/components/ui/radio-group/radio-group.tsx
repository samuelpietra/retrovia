'use client';

import type { ComponentProps } from 'react';
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import { cn } from '@/lib/utils';
import { useFieldGroup } from '../hooks/use-field';

export function RadioGroup({
  className,
  ...props
}: ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return (
    <RadioGroupPrimitive.Root
      className={cn('mt-2 grid auto-cols-fr grid-flow-col gap-2', className)}
      {...useFieldGroup()}
      {...props}
    />
  );
}

export function RadioGroupItem({
  className,
  children,
  ...props
}: ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      className={cn(
        'min-h-touch rounded-control bg-fill px-3 text-body font-semibold transition-colors hover:bg-rule',
        'data-[state=checked]:bg-ink data-[state=checked]:text-ground disabled:opacity-50',
        'focus-visible:outline-ink',
        className,
      )}
      {...props}
    >
      <span className="block pt-optical">{children}</span>
    </RadioGroupPrimitive.Item>
  );
}
