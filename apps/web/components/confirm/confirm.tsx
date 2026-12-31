'use client';

import { useRef, useState, type ReactElement } from 'react';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

type ConfirmProps = {
  /** The button that asks. Without one, `asking` opens the question. */
  children?: ReactElement;
  asking?: boolean;
  onStay?: () => void;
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
  asking = false,
  onStay,
  title,
  stay,
  action,
  onConfirm,
  waiting = false,
  error,
  large = false,
}: ConfirmProps) {
  const [open, setOpen] = useState(false);
  const focusedBefore = useRef<Element>(null);

  return (
    <AlertDialog
      open={open || asking}
      onOpenChange={(next) => {
        if (waiting) return;
        setOpen(next);
        if (!next) onStay?.();
      }}
    >
      {children ? (
        <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      ) : null}
      <AlertDialogContent
        aria-describedby={undefined}
        className={large ? 'sheet-on-highway' : undefined}
        onOpenAutoFocus={() => {
          focusedBefore.current = document.activeElement;
        }}
        onCloseAutoFocus={(event) => {
          // Radix only knows how to give the focus back to a button that asks.
          if (children) return;
          event.preventDefault();
          (focusedBefore.current as HTMLElement | null)?.focus();
        }}
      >
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <div className="mt-5 grid gap-3">
          <Button variant="danger" loading={waiting} onClick={onConfirm}>
            {action}
          </Button>
          <AlertDialogCancel asChild>
            <Button variant="outline" disabled={waiting}>
              {stay}
            </Button>
          </AlertDialogCancel>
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
