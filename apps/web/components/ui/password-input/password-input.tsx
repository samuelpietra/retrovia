'use client';

import {
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/utils';
import { FieldContext } from '../hooks/use-field';
import { Input } from '../input';

type PasswordInputProps = Omit<
  ComponentProps<typeof Input>,
  'type' | 'onClear' | 'clearLabel'
> & { showLabel: ReactNode; hideLabel: ReactNode };

export function PasswordInput({
  showLabel,
  hideLabel,
  className,
  ...props
}: PasswordInputProps) {
  const field = useContext(FieldContext);
  const [visible, setVisible] = useState(false);
  const container = useRef<HTMLSpanElement>(null);

  // Out of sight while it is sent, and out of the browser's history of text fields.
  useEffect(() => {
    const form = container.current?.closest('form');
    const hide = () => setVisible(false);
    form?.addEventListener('submit', hide);
    return () => form?.removeEventListener('submit', hide);
  }, []);

  return (
    <span ref={container} className="relative block">
      <Input
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        spellCheck={false}
        className={cn('pe-24', className)}
        {...props}
      />
      <button
        type="button"
        aria-describedby={field?.labelId}
        onClick={() => setVisible(!visible)}
        className="absolute -end-1.5 top-0 min-h-touch px-1.5 pt-optical text-small font-bold disabled:text-muted"
      >
        {visible ? hideLabel : showLabel}
      </button>
    </span>
  );
}
