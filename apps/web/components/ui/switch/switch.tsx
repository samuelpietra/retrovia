'use client';

import type { ComponentProps } from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { cn } from '@/lib/utils';
import { useFieldControl } from '../hooks/use-field';

export function Switch({
  className,
  ...props
}: Omit<ComponentProps<typeof SwitchPrimitive.Root>, 'children'>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        'group grid h-touch shrink-0 place-items-center disabled:opacity-50',
        className,
      )}
      {...useFieldControl()}
      {...props}
    >
      <span className="flex h-7 w-12 items-center rounded-pill bg-edge p-1 transition-colors group-data-[state=checked]:bg-switch-on">
        <SwitchPrimitive.Thumb className="size-5 rounded-pill bg-on-solid transition-transform data-[state=checked]:translate-x-5 rtl:data-[state=checked]:-translate-x-5" />
      </span>
    </SwitchPrimitive.Root>
  );
}
