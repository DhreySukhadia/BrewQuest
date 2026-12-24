'use client';

import React, { useId, useState } from 'react';
import { RATING_LABELS, type RatingValue } from '@/lib/brewquest-labels';
import { cn } from '@/lib/utils';

const VALUES: readonly RatingValue[] = [1, 2, 3, 4, 5];

/** Empty dots are rings, not pale fills, so the scale is visible without good colour vision. */
const dot = (filled: boolean) =>
  cn('rounded-full border', filled ? 'border-accent bg-accent' : 'border-outline bg-transparent');

export interface RatingDisplayProps {
  /** Whole number from 1 to 5. */
  value: number;
  size?: 'sm' | 'md';
  className?: string;
}

export function RatingDisplay({ value, size = 'sm', className }: RatingDisplayProps) {
  return (
    <span
      role="img"
      aria-label={`Rated ${value} out of 5`}
      className={cn('inline-flex items-center gap-1.5', className)}
    >
      {VALUES.map((step) => (
        <span
          key={step}
          className={cn(dot(step <= value), size === 'sm' ? 'h-2 w-2' : 'h-2.5 w-2.5')}
        />
      ))}
    </span>
  );
}

export interface RatingInputProps {
  /** Null until the user has chosen. */
  value: number | null;
  onChange: (value: RatingValue) => void;
  label?: string;
  hideLabel?: boolean;
  /** Only needed when the form is read by field name. */
  name?: string;
  error?: string | null;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Five radio buttons drawn as dots, so arrow keys and screen readers work as usual. */
export function RatingInput({
  value,
  onChange,
  label = 'Your rating',
  hideLabel = false,
  name,
  error,
  required,
  disabled,
  className,
}: RatingInputProps) {
  const id = useId();
  const [preview, setPreview] = useState<RatingValue | null>(null);
  const shown = (disabled ? null : preview) ?? value ?? 0;
  const errorId = `${id}-error`;

  return (
    <fieldset
      role="radiogroup"
      aria-required={required}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      disabled={disabled}
      className={cn('min-w-0 disabled:opacity-60', className)}
    >
      <legend className={cn('text-body-md text-foreground font-medium', hideLabel && 'sr-only')}>
        {label}
      </legend>
      <div className="flex flex-wrap items-center gap-x-4">
        {/* Pulled left so the first dot, not its touch area, lines up with the label. */}
        <div className="-ml-3 flex" onPointerLeave={() => setPreview(null)}>
          {VALUES.map((step) => (
            <label
              key={step}
              className={cn(
                'relative flex h-11 w-11 items-center justify-center',
                disabled ? 'cursor-not-allowed' : 'cursor-pointer',
              )}
              onPointerEnter={(event) => event.pointerType === 'mouse' && setPreview(step)}
            >
              <input
                type="radio"
                name={name ?? id}
                value={step}
                checked={value === step}
                required={required}
                onChange={() => onChange(step)}
                className="peer sr-only"
              />
              <span className="sr-only">
                {step} of 5: {RATING_LABELS[step]}
              </span>
              <span
                aria-hidden
                className={cn(
                  dot(step <= shown),
                  'peer-focus-visible:ring-ring peer-focus-visible:ring-offset-background h-5 w-5 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2',
                )}
              />
            </label>
          ))}
        </div>
        <p aria-hidden className="text-body-md text-muted-foreground">
          {shown ? RATING_LABELS[shown as RatingValue] : 'Not rated yet'}
        </p>
      </div>
      {error ? (
        <p id={errorId} className="text-body-sm text-destructive mt-1">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
