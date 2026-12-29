import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Icon({
  path,
  className,
  ...props
}: ComponentProps<'svg'> & { path: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={cn('size-6 shrink-0', className)}
      {...props}
    >
      <path d={path} />
    </svg>
  );
}
