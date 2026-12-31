'use client';

import type { ComponentProps } from 'react';
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import { cva, type VariantProps } from 'class-variance-authority';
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

const itemVariants = cva(
  'min-h-touch transition-colors focus-visible:outline-ink disabled:opacity-50',
  {
    variants: {
      variant: {
        button:
          'rounded-control bg-fill px-3 text-body font-semibold hover:bg-rule data-[state=checked]:bg-ink data-[state=checked]:text-ground',
        // Changes what is under it, so it doesn't look like an answer.
        tab: 'border-b-3 border-transparent text-small font-semibold text-muted hover:text-ink data-[state=checked]:border-ink data-[state=checked]:text-ink',
      },
    },
    defaultVariants: { variant: 'button' },
  },
);

export function RadioGroupItem({
  className,
  variant,
  children,
  ...props
}: ComponentProps<typeof RadioGroupPrimitive.Item> &
  VariantProps<typeof itemVariants>) {
  return (
    <RadioGroupPrimitive.Item
      className={cn(itemVariants({ variant }), className)}
      {...props}
    >
      <span className="block pt-optical">{children}</span>
    </RadioGroupPrimitive.Item>
  );
}
