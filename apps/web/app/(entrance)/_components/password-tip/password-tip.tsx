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
  const t = useTranslations('choosePassword.tip');
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [suggestion, setSuggestion] = useState('');
  const used = useRef(false);

  // Waits for the suggestion, so the sheet doesn't change while it opens.
  async function changeOpen(open: boolean) {
    if (open) {
      used.current = false;
      setSuggestion(await suggestPassword(locale));
    }
    setOpen(open);
  }

  return (
    <Dialog open={open} onOpenChange={(open) => void changeOpen(open)}>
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
        <p className="my-4 grid min-h-cta place-items-center rounded-control bg-fill px-3 pt-optical text-center text-control font-heavy">
          {suggestion}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <DialogClose asChild>
            <Button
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
