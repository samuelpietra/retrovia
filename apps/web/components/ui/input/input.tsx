'use client';

import { useImperativeHandle, useRef, type ComponentProps } from 'react';
import { mdiCloseCircle } from '@mdi/js';
import { cn } from '@/lib/utils';
import { useFieldControl } from '../hooks/use-field';
import { Icon } from '../icon';

type ClearProps =
  | { onClear: () => void; clearLabel: string }
  | { onClear?: undefined; clearLabel?: undefined };

type InputProps = ComponentProps<'input'> & ClearProps;

export function Input({
  ref,
  className,
  onClear,
  clearLabel,
  // A blank placeholder lets CSS tell an empty field from a filled one.
  placeholder = ' ',
  ...props
}: InputProps) {
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current as HTMLInputElement);

  return (
    <span className="relative block">
      <input
        ref={input}
        placeholder={placeholder}
        className={cn(
          'peer min-h-touch w-full rounded-none border-b-2 border-edge pt-2 pb-1 text-control text-ellipsis',
          'placeholder:text-muted focus:border-ink focus-visible:outline-none aria-invalid:border-danger',
          'disabled:border-rule disabled:text-muted',
          onClear && 'pe-10',
          className,
        )}
        {...useFieldControl()}
        {...props}
      />
      {onClear && (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => {
            onClear();
            input.current?.focus();
          }}
          className="absolute -end-3 top-0 grid size-touch place-items-center text-muted peer-placeholder-shown:hidden peer-disabled:hidden hover:text-ink"
        >
          <Icon path={mdiCloseCircle} className="size-5" />
        </button>
      )}
    </span>
  );
}
