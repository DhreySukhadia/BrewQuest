'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { CloseIcon, SealIcon } from '../ui/icons';

/** `unlock` celebrates a new Passport card, level or badge. */
export type ToastVariant = 'info' | 'success' | 'error' | 'unlock';

export interface ToastOptions {
  title: string;
  description?: string;
  variant?: ToastVariant;
  /** Small line above an `unlock` title. */
  eyebrow?: string;
  /** Milliseconds on screen. 0 keeps it until dismissed, which is the default for errors. */
  duration?: number;
}

export interface ToastContextValue {
  /** Shows a toast and returns its id. */
  toast: (options: ToastOptions) => number;
  dismiss: (id: number) => void;
}

interface ToastItem extends ToastOptions {
  id: number;
}

const DURATIONS: Record<ToastVariant, number> = {
  info: 6000,
  success: 6000,
  error: 0,
  unlock: 9000,
};
const MAX_VISIBLE = 4;

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside <ToastProvider>');
  return context;
}

let nextId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);
  const toast = useCallback((options: ToastOptions) => {
    const id = nextId++;
    setItems((current) => [...current, { ...options, id }].slice(-MAX_VISIBLE));
    return id;
  }, []);
  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  const render = (isError: boolean) =>
    items
      .filter(({ variant }) => (variant === 'error') === isError)
      .map((item) => <Toast key={item.id} {...item} onDismiss={dismiss} />);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <section
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col gap-3 p-5 sm:left-auto sm:w-[26rem]"
      >
        {/* Both regions are always there: screen readers only announce changes to known ones. */}
        <div aria-live="polite" className="flex flex-col gap-3">
          {render(false)}
        </div>
        <div aria-live="assertive" className="flex flex-col gap-3">
          {render(true)}
        </div>
      </section>
    </ToastContext.Provider>
  );
}

const RULES: Record<ToastVariant, string> = {
  info: 'border-l-caramel',
  success: 'border-l-accent',
  error: 'border-l-destructive',
  unlock: 'border-l-caramel',
};

function Toast({
  id,
  title,
  description,
  variant = 'info',
  eyebrow = 'Added to your Passport',
  duration = DURATIONS[variant],
  onDismiss,
}: ToastItem & { onDismiss: (id: number) => void }) {
  // Reading with the mouse or keyboard on the toast stops the clock; leaving starts it again.
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;

  useEffect(() => {
    if (paused || duration <= 0) return;
    const timer = setTimeout(() => onDismiss(id), duration);
    return () => clearTimeout(timer);
  }, [paused, duration, id, onDismiss]);

  const unlock = variant === 'unlock';
  return (
    <div
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      className={cn(
        'shadow-overlay motion-safe:animate-rise-in pointer-events-auto flex items-start gap-4 rounded-lg border border-l-2 py-4 pl-5 pr-2',
        unlock
          ? 'bg-primary-container text-primary-foreground border-transparent'
          : 'bg-popover text-popover-foreground border-border',
        RULES[variant],
      )}
    >
      {unlock ? <SealIcon className="text-accent-container mt-0.5 h-9 w-9" /> : null}
      <div className="min-w-0 flex-1 py-0.5">
        {unlock ? (
          <p className="text-label-sm text-accent-container mb-1.5 uppercase">{eyebrow}</p>
        ) : null}
        <p
          className={cn(
            'break-words',
            unlock ? 'font-display text-headline-sm font-normal' : 'text-title-md',
            variant === 'error' && 'text-destructive',
          )}
        >
          {title}
        </p>
        {description ? (
          <p
            className={cn(
              'text-body-md mt-1 break-words',
              unlock ? 'text-primary-foreground/80' : 'text-muted-foreground',
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        aria-label={`Dismiss: ${title}`}
        onClick={() => onDismiss(id)}
        className={cn(
          '-my-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-2',
          unlock
            ? 'text-primary-foreground/80 hover:text-primary-foreground focus-visible:ring-accent-container'
            : 'text-muted-foreground hover:text-foreground focus-visible:ring-ring',
        )}
      >
        <CloseIcon />
      </button>
    </div>
  );
}
