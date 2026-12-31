import { useLayoutEffect, useRef } from 'react';
import { useFormatter } from 'next-intl';
import { Input, type ClearProps } from '@/components/ui/input';

/** A separator with one or two digits, at the end. No language groups so few. */
const TENTHS = /[.,]\d{1,2}$/;

type NumberInputProps = {
  value?: number;
  onChange: (value?: number) => void;
  onBlur?: () => void;
  maxDigits: number;
  /** A year has no separator, and an odometer does. */
  grouped?: boolean;
  placeholder?: string;
  className?: string;
  clearClassName?: string;
} & ClearProps;

/** Takes only digits, and writes them the way the person's language does. */
export function NumberInput({
  value,
  onChange,
  maxDigits,
  grouped = false,
  ...props
}: NumberInputProps) {
  const format = useFormatter();
  const input = useRef<HTMLInputElement>(null);
  const digitsAfterCaret = useRef<number>(undefined);
  const text =
    value === undefined ? '' : format.number(value, { useGrouping: grouped });

  // A separator comes and goes, so the caret stays by the digit it was at.
  useLayoutEffect(() => {
    if (digitsAfterCaret.current === undefined) return;
    let caret = text.length;
    for (let left = digitsAfterCaret.current; left > 0 && caret > 0; caret--) {
      if (/\d/.test(text[caret - 1]!)) left--;
    }
    digitsAfterCaret.current = undefined;
    input.current?.setSelectionRange(caret, caret);
  });

  return (
    <Input
      ref={input}
      inputMode="numeric"
      autoComplete="off"
      value={text}
      onChange={({ target, nativeEvent }) => {
        const { inputType } = nativeEvent as InputEvent;
        const caret = target.selectionStart ?? undefined;
        const isPasted = inputType === 'insertFromPaste';
        const typed = isPasted
          ? target.value.replace(TENTHS, '')
          : target.value;
        let before = keepDigits(typed.slice(0, caret));
        let after = keepDigits(typed.slice(caret ?? typed.length));

        // Only a separator was deleted, and it would come right back.
        if (before + after === keepDigits(text)) {
          if (inputType === 'deleteContentBackward')
            before = before.slice(0, -1);
          if (inputType === 'deleteContentForward') after = after.slice(1);
        }
        digitsAfterCaret.current = after.length;
        const digits = (before + after).slice(0, maxDigits);
        onChange(digits === '' ? undefined : Number(digits));
      }}
      {...props}
    />
  );
}

const keepDigits = (text: string) => text.replace(/\D/g, '');
