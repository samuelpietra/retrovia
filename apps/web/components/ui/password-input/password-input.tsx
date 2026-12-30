'use client';

import { useContext, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { FieldContext } from '../hooks/use-field';
import { Input, type ClearProps } from '../input';

type PasswordInputProps = Omit<
  ComponentProps<typeof Input>,
  'type' | 'onClear' | 'clearLabel' | 'clearClassName'
> &
  ClearProps & {
    visible: boolean;
    onVisibleChange: (visible: boolean) => void;
    showLabel: ReactNode;
    hideLabel: ReactNode;
  };

export function PasswordInput({
  visible,
  onVisibleChange,
  showLabel,
  hideLabel,
  className,
  ...props
}: PasswordInputProps) {
  const field = useContext(FieldContext);

  return (
    <span className="relative block">
      <Input
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        spellCheck={false}
        className={cn(props.onClear ? 'pe-28!' : 'pe-24', className)}
        clearClassName="end-17"
        {...props}
      />
      <button
        type="button"
        aria-describedby={field?.labelId}
        // Leaving another field can show an error, which would move this away from the click.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onVisibleChange(!visible)}
        className="absolute -end-1.5 top-0 min-h-touch px-1.5 pt-optical text-small font-bold disabled:text-placeholder"
      >
        {visible ? hideLabel : showLabel}
      </button>
    </span>
  );
}
