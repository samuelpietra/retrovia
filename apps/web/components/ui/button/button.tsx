'use client';

import type { ComponentProps, MouseEvent } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { Spinner } from '../spinner';

export const buttonVariants = cva(
  'inline-flex items-center gap-2 rounded-control outline-ink transition-colors off:no-underline',
  {
    variants: {
      variant: {
        primary:
          'min-h-cta w-full justify-center bg-ink px-4 text-center text-control font-bold text-ground hover:bg-ink/85 off:bg-disabled off:text-muted',
        highlight:
          'min-h-cta w-full justify-center bg-highlight px-4 text-center text-control font-heavy text-on-highlight hover:bg-highlight/85 off:bg-disabled off:text-muted',
        outline:
          'min-h-cta w-full justify-center border-2 border-ink px-4 text-center text-control font-bold hover:bg-fill off:border-disabled off:bg-transparent off:text-muted',
        secondary:
          'min-h-touch justify-center bg-fill px-4 text-center text-body font-semibold hover:bg-rule off:bg-disabled off:text-muted',
        danger:
          'min-h-cta w-full justify-center bg-danger-solid px-4 text-center text-control font-bold text-on-solid hover:bg-danger-solid/85 off:bg-disabled off:text-muted',
        quiet:
          'min-h-touch text-start text-body font-semibold underline-offset-4 hover:underline off:text-placeholder',
        'quiet-danger':
          'min-h-touch text-start text-body font-semibold text-danger underline-offset-4 hover:underline off:text-placeholder',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
);

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & { loading?: boolean };

export function Button({
  className,
  variant,
  type = 'button',
  loading = false,
  onClick,
  children,
  ...props
}: ButtonProps) {
  // `disabled` would drop keyboard focus in the middle of the request.
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (loading) event.preventDefault();
    else onClick?.(event);
  }

  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant }), className)}
      aria-disabled={loading || undefined}
      onClick={handleClick}
      {...props}
    >
      {loading ? <Spinner /> : null}
      <span className="pt-optical">{children}</span>
    </button>
  );
}
