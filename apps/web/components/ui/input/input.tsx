'use client';

import { useImperativeHandle, useRef, type ComponentProps } from 'react';
import { mdiCloseCircle } from '@mdi/js';
import { cn } from '@/lib/utils';
import { useFieldControl } from '../hooks/use-field';
import { Icon } from '../icon';

/** Pass both to get a button that empties the field. */
export type ClearProps =
  | { onClear: () => void; clearLabel: string }
  | { onClear?: undefined; clearLabel?: undefined };

type InputProps = ComponentProps<'input'> &
  ClearProps & {
    /** Moves the clear button, when the end of the field is taken. */
    clearClassName?: string;
  };

export function Input({
  ref,
  className,
  onClear,
  clearLabel,
  clearClassName = '-end-3',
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
          'placeholder:text-placeholder focus:border-ink focus-visible:outline-none aria-invalid:border-danger',
          'disabled:border-rule disabled:text-muted',
          onClear && 'pe-10',
          className,
        )}
        {...useFieldControl()}
        {...props}
      />
      {onClear ? (
        <button
          type="button"
          aria-label={clearLabel}
          // Like the browser's own clear button: Tab goes straight to the next field.
          tabIndex={-1}
          // Leaving another field can show an error, which would move this away from the click.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            onClear();
            input.current?.focus();
          }}
          className={cn(
            'absolute top-0 grid size-touch place-items-center text-muted peer-placeholder-shown:hidden peer-disabled:hidden hover:text-ink',
            clearClassName,
          )}
        >
          <Icon path={mdiCloseCircle} className="size-5" />
        </button>
      ) : null}
    </span>
  );
}
