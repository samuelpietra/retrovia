'use client';

import { useRef, type ComponentProps } from 'react';
import { mdiCloseCircle } from '@mdi/js';
import { cn } from '@/lib/utils';
import { useFieldControl } from '../hooks/use-field';
import { Icon } from '../icon';
import type { ClearProps } from '../input';

/** Grows with the text. A browser that can't do it scrolls inside. */
export function Textarea({
  className,
  onClear,
  clearLabel,
  placeholder = ' ',
  ...props
}: ComponentProps<'textarea'> & ClearProps) {
  const textarea = useRef<HTMLTextAreaElement>(null);

  return (
    <span className="relative block">
      <textarea
        ref={textarea}
        placeholder={placeholder}
        className={cn(
          'peer block min-h-touch w-full resize-none rounded-none border-b-2 border-edge pt-2.5 pb-1 field-sizing-content placeholder:text-placeholder focus:border-ink focus-visible:outline-none disabled:border-rule disabled:text-muted aria-invalid:border-danger',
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
          tabIndex={-1}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            onClear();
            textarea.current?.focus();
          }}
          className="absolute -end-3 top-0 grid size-touch place-items-center text-muted peer-placeholder-shown:hidden peer-disabled:hidden hover:text-ink"
        >
          <Icon path={mdiCloseCircle} className="size-5" />
        </button>
      ) : null}
    </span>
  );
}
