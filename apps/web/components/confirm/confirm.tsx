'use client';

import { useState, type ReactElement } from 'react';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

type ConfirmProps = {
  /** The button that asks. */
  children: ReactElement;
  title: string;
  stay: string;
  action: string;
  onConfirm: () => void;
  /** Keeps the question open until the answer comes. */
  waiting?: boolean;
  error?: string;
  /** On a screen that grows on a large monitor. */
  large?: boolean;
};

export function Confirm({
  children,
  title,
  stay,
  action,
  onConfirm,
  waiting = false,
  error,
  large = false,
}: ConfirmProps) {
  const [open, setOpen] = useState(false);

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!waiting) setOpen(next);
      }}
    >
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent
        aria-describedby={undefined}
        className={large ? 'sheet-on-highway' : undefined}
      >
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <div className="mt-5 grid gap-3">
          <AlertDialogCancel asChild>
            <Button variant="outline" disabled={waiting}>
              {stay}
            </Button>
          </AlertDialogCancel>
          <Button variant="danger" loading={waiting} onClick={onConfirm}>
            {action}
          </Button>
        </div>
        <div role="alert">
          {error ? (
            <p className="pt-3 text-small font-semibold text-danger">{error}</p>
          ) : null}
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
