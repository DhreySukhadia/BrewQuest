'use client';

import React, { useEffect, useId, useRef } from 'react';
import { cn } from '@/lib/utils';
import { Button } from './button';

export interface DialogProps {
  /** Toggle this and leave the component mounted, so focus returns to where it was. */
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  /** False while something can't be interrupted: Escape and the backdrop then do nothing. */
  dismissible?: boolean;
  role?: 'dialog' | 'alertdialog';
  className?: string;
}

/**
 * Modal built on the browser's own `<dialog>`, which keeps focus inside, makes the page behind
 * inert, handles Escape and gives focus back afterwards.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  dismissible = true,
  role = 'dialog',
  className,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    if (!dialog.open) dialog.showModal();

    // Stop the page behind from scrolling, without it jumping sideways as the scrollbar goes.
    const { style } = document.body;
    const previous = { overflow: style.overflow, paddingRight: style.paddingRight };
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    style.overflow = 'hidden';
    if (scrollbar > 0) style.paddingRight = `${scrollbar}px`;
    return () => {
      Object.assign(style, previous);
      dialog.close();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      role={role}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (dismissible) onClose();
      }}
      onClose={() => {
        // Chrome closes on a second Escape whatever `cancel` says, so catch up with it here.
        if (!open || ref.current?.open) return;
        if (dismissible) onClose();
        else ref.current?.showModal();
      }}
      onMouseDown={(event) => {
        // The panel covers the dialog, so only the backdrop has the dialog itself as target.
        if (dismissible && event.target === event.currentTarget) onClose();
      }}
      className={cn(
        // The backdrop can't use the theme's CSS variables in older browsers.
        'bg-popover text-popover-foreground border-border shadow-overlay motion-safe:open:animate-rise-in motion-safe:backdrop:animate-fade-in w-[calc(100%-2.5rem)] max-w-md rounded-lg border p-0 backdrop:bg-[#2B1D14]/50',
        className,
      )}
    >
      <div className="p-6 sm:p-8">
        <h2 id={titleId} className="font-display text-headline-sm text-primary font-normal">
          {title}
        </h2>
        {description ? (
          <div id={descriptionId} className="text-body-md text-muted-foreground mt-2">
            {description}
          </div>
        ) : null}
        {children}
        {footer ? <div className="mt-8 flex justify-end gap-3">{footer}</div> : null}
      </div>
    </dialog>
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  title: React.ReactNode;
  /** Say what will happen, and whether it can be undone. */
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Red confirm button, for deleting. */
  destructive?: boolean;
  /** While the action runs: shows a spinner and keeps the dialog open. */
  pending?: boolean;
  /** Shown inside the dialog, since a toast would sit behind it. */
  error?: string | null;
}

/** Asks before something important. Focus starts on Cancel, the safe answer. */
export function ConfirmDialog({
  open,
  onConfirm,
  onCancel,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  pending = false,
  error,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      role="alertdialog"
      title={title}
      description={description}
      dismissible={!pending}
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            className="flex-1 sm:flex-none"
            onClick={onCancel}
            disabled={pending}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={destructive ? 'destructive' : 'primary'}
            className="flex-1 sm:flex-none"
            onClick={onConfirm}
            isLoading={pending}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {error ? (
        <p
          role="alert"
          className="text-body-sm text-destructive border-destructive mt-4 border-l-2 pl-3"
        >
          {error}
        </p>
      ) : null}
    </Dialog>
  );
}
