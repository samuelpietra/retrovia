'use client';

import { useImperativeHandle, useRef, type ComponentProps } from 'react';
import { mdiCloseCircle } from '@mdi/js';
import { cn } from '@/lib/utils';
import { useBoxed, useFieldControl } from '../hooks/use-field';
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
  clearClassName,
  // A blank placeholder lets CSS tell an empty field from a filled one.
  placeholder = ' ',
  ...props
}: InputProps) {
  const boxed = useBoxed();
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current as HTMLInputElement);

  return (
    <span className="relative block">
      <input
        ref={input}
        placeholder={placeholder}
        className={cn(
          'peer w-full rounded-none text-ellipsis placeholder:text-placeholder focus-visible:outline-none disabled:text-muted',
          boxed
            ? 'min-h-10 pt-1 font-semibold'
            : 'min-h-touch border-b-2 border-edge pt-2 pb-1 focus:border-ink disabled:border-rule aria-invalid:border-danger',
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
            'absolute grid size-touch place-items-center text-muted peer-placeholder-shown:hidden peer-disabled:hidden hover:text-ink',
            boxed ? '-top-1 group-not-focus-within/cell:hidden' : 'top-0',
            clearClassName ?? (boxed ? '-end-2.5' : '-end-3'),
          )}
        >
          <Icon path={mdiCloseCircle} className="size-5" />
        </button>
      ) : null}
    </span>
  );
}
