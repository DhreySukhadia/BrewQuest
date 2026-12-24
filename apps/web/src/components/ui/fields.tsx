'use client';

import React, { useId } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDownIcon } from './icons';

interface FieldBaseProps {
  id?: string;
  label: string;
  /** Keeps the label for screen readers only, e.g. for a search box. */
  hideLabel?: boolean;
  /** A word or two opposite the label, e.g. "Optional". */
  hint?: React.ReactNode;
  /** A sentence under the field. */
  description?: React.ReactNode;
  error?: string | null;
}

const CONTROL =
  'text-body-md text-foreground placeholder:text-outline bg-secondary/80 border-border/70 hover:border-outline/60 focus:bg-popover w-full rounded-sm border-b px-4 outline-none transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60';

/** Ids and ARIA attributes that tie a control to its hint, description and error. */
function useField({ id, hint, description, error }: Omit<FieldBaseProps, 'label'>, extra?: string) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const ids = {
    hint: `${controlId}-hint`,
    description: `${controlId}-description`,
    error: `${controlId}-error`,
  };
  const describedBy =
    [hint && ids.hint, extra, description && ids.description, error && ids.error]
      .filter(Boolean)
      .join(' ') || undefined;
  return {
    ids,
    control: {
      id: controlId,
      'aria-invalid': error ? (true as const) : undefined,
      'aria-describedby': describedBy,
    },
  };
}

/** Label row, the line that draws along the bottom edge on focus, and the text underneath. */
function FieldFrame({
  controlId,
  ids,
  label,
  hideLabel,
  hint,
  description,
  error,
  children,
}: FieldBaseProps & {
  controlId: string;
  ids: { hint: string; description: string; error: string };
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className={cn('flex items-baseline justify-between gap-3', hideLabel && 'sr-only')}>
        <label htmlFor={controlId} className="text-body-md text-foreground font-medium">
          {label}
        </label>
        {hint ? (
          <span id={ids.hint} className="text-body-sm text-outline">
            {hint}
          </span>
        ) : null}
      </div>
      <div
        className={cn(
          'relative rounded-sm',
          'after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:origin-left after:scale-x-0 after:transition-transform after:duration-300 after:ease-out focus-within:after:scale-x-100 motion-reduce:after:transition-none',
          error ? 'after:bg-destructive after:scale-x-100' : 'after:bg-coffee-brown',
        )}
      >
        {children}
      </div>
      {description ? (
        <p id={ids.description} className="text-body-sm text-outline">
          {description}
        </p>
      ) : null}
      {error ? (
        <p id={ids.error} className="text-body-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export interface TextFieldProps
  extends FieldBaseProps, Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id'> {
  /** Decoration inside the field on the left, e.g. a search icon. */
  leading?: React.ReactNode;
  /** Content inside the field on the right: a unit such as "g", or a button. */
  trailing?: React.ReactNode;
}

/** Single-line field with the same look as the login and register forms. */
export const TextField = React.forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  {
    id,
    label,
    hideLabel,
    hint,
    description,
    error,
    leading,
    trailing,
    className,
    'aria-describedby': extra,
    ...props
  },
  ref,
) {
  const { control, ids } = useField({ id, hint, description, error }, extra);
  return (
    <FieldFrame controlId={control.id} {...{ ids, label, hideLabel, hint, description, error }}>
      {leading ? (
        <span className="text-outline pointer-events-none absolute inset-y-0 left-4 flex items-center">
          {leading}
        </span>
      ) : null}
      <input
        ref={ref}
        className={cn(CONTROL, 'h-[3.25rem]', leading && 'pl-11', trailing && 'pr-12', className)}
        {...props}
        {...control}
      />
      {trailing ? (
        <span className="text-body-sm text-outline absolute inset-y-0 right-0 flex min-w-12 items-center justify-center">
          {trailing}
        </span>
      ) : null}
    </FieldFrame>
  );
});

export interface TextareaProps
  extends FieldBaseProps, Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    id,
    label,
    hideLabel,
    hint,
    description,
    error,
    className,
    rows = 4,
    'aria-describedby': extra,
    ...props
  },
  ref,
) {
  const { control, ids } = useField({ id, hint, description, error }, extra);
  return (
    <FieldFrame controlId={control.id} {...{ ids, label, hideLabel, hint, description, error }}>
      <textarea
        ref={ref}
        rows={rows}
        className={cn(CONTROL, 'block min-h-[6.5rem] resize-y py-3', className)}
        {...props}
        {...control}
      />
    </FieldFrame>
  );
});

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends FieldBaseProps, Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'multiple'> {
  /** Or pass `<option>` / `<optgroup>` children instead. */
  options?: readonly SelectOption[];
  /** First option, with an empty value. It can be chosen again unless the field is `required`. */
  placeholder?: string;
}

/** The browser's own select, so keyboard and phone pickers work as people expect. */
export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    id,
    label,
    hideLabel,
    hint,
    description,
    error,
    options,
    placeholder,
    children,
    className,
    required,
    'aria-describedby': extra,
    ...props
  },
  ref,
) {
  const { control, ids } = useField({ id, hint, description, error }, extra);
  return (
    <FieldFrame controlId={control.id} {...{ ids, label, hideLabel, hint, description, error }}>
      <select
        ref={ref}
        required={required}
        className={cn(
          CONTROL,
          'h-[3.25rem] cursor-pointer appearance-none truncate pr-11',
          className,
        )}
        {...props}
        {...control}
      >
        {placeholder !== undefined ? (
          <option value="" disabled={required}>
            {placeholder}
          </option>
        ) : null}
        {options?.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
        {children}
      </select>
      <ChevronDownIcon className="text-outline pointer-events-none absolute right-4 top-1/2 -translate-y-1/2" />
    </FieldFrame>
  );
});
