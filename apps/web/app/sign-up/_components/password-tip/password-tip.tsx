'use client';

import { useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { suggestPassword } from './suggest-password';

type PasswordTipProps = {
  onUse: (password: string) => void;
  /** Runs after the sheet is gone, when the field can take the focus. */
  onUsed: () => void;
};

export function PasswordTip({ onUse, onUsed }: PasswordTipProps) {
  const t = useTranslations('signUp.tip');
  const locale = useLocale();
  const [suggestion, setSuggestion] = useState('');
  const used = useRef(false);

  function suggest(open: boolean) {
    if (!open) return;
    used.current = false;
    setSuggestion('');
    void suggestPassword(locale).then(setSuggestion);
  }

  return (
    <Dialog onOpenChange={suggest}>
      <DialogTrigger asChild>
        <Button
          variant="quiet"
          className="-mt-1 underline"
          // Leaving the email can show an error, which would move this away from the click.
          onMouseDown={(event) => event.preventDefault()}
        >
          {t('open')}
        </Button>
      </DialogTrigger>
      <DialogContent
        className="sheet-on-highway"
        onCloseAutoFocus={(event) => {
          if (!used.current) return;
          event.preventDefault();
          onUsed();
        }}
      >
        <DialogTitle>{t('title')}</DialogTitle>
        <DialogDescription>{t('description')}</DialogDescription>
        <p
          aria-live="polite"
          className="my-4 grid min-h-cta place-items-center rounded-control bg-fill px-3 pt-optical text-center text-control font-heavy"
        >
          {suggestion}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <DialogClose asChild>
            <Button
              disabled={!suggestion}
              onClick={() => {
                used.current = true;
                onUse(suggestion);
              }}
            >
              {t('use')}
            </Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant="outline">{t('close')}</Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
