'use client';

import React, { useId } from 'react';
import { AttributeChip, RatingInput, Textarea, TextField } from '@/components';
import { ChevronDownIcon } from '@/components/ui/icons';
import type { BrewMethod } from '@/lib/api/types';
import { BREW_METHOD_LABELS, labelOptions } from '@/lib/brewquest-labels';
import { cn } from '@/lib/utils';
import {
  type BrewFormErrors,
  type BrewFormValues,
  formRatio,
  GRIND_SIZE_MAX,
  NOTES_MAX,
  toLocalInput,
} from '../lib/brew-form';

export interface BrewFieldsProps {
  form: BrewFormValues;
  errors: BrewFormErrors;
  onChange: (changes: Partial<BrewFormValues>) => void;
}

const METHODS = labelOptions(BREW_METHOD_LABELS);

/** Method, rating, time and notes: everything a quick log needs. */
export function BrewBasicsFields({ form, errors, onChange }: BrewFieldsProps) {
  const id = useId();
  return (
    <div className="space-y-8">
      <div
        role="group"
        aria-labelledby={`${id}-method`}
        aria-describedby={errors.brewMethod ? `${id}-method-error` : undefined}
        data-invalid={errors.brewMethod ? true : undefined}
      >
        <p id={`${id}-method`} className="text-body-md text-foreground mb-3 font-medium">
          How did you brew it?
        </p>
        <div className="flex flex-wrap gap-2">
          {METHODS.map(({ value, label }) => (
            <AttributeChip
              key={value}
              variant="selectable"
              label={label}
              state={form.brewMethod === value ? 'selected' : 'idle'}
              onToggle={() => onChange({ brewMethod: value as BrewMethod, methodIsAuto: false })}
            />
          ))}
        </div>
        {errors.brewMethod ? (
          <p id={`${id}-method-error`} className="text-body-sm text-destructive mt-2">
            {errors.brewMethod}
          </p>
        ) : null}
      </div>

      <RatingInput
        required
        value={form.rating}
        onChange={(rating) => onChange({ rating })}
        error={errors.rating}
      />

      <TextField
        type="datetime-local"
        label="When"
        min="1900-01-02T00:00"
        max={toLocalInput(new Date())}
        value={form.brewedAt}
        error={errors.brewedAt}
        onChange={(event) => onChange({ brewedAt: event.target.value })}
      />

      <Textarea
        label="Tasting notes"
        hint={form.tastingNotes ? `${form.tastingNotes.length}/${NOTES_MAX}` : 'Optional'}
        placeholder="What stood out?"
        maxLength={NOTES_MAX}
        value={form.tastingNotes}
        onChange={(event) => onChange({ tastingNotes: event.target.value })}
      />
    </div>
  );
}

export interface DisclosureProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  className?: string;
}

/** A section that stays closed until asked for. */
export function Disclosure({
  title,
  description,
  open,
  onOpenChange,
  children,
  className,
}: DisclosureProps) {
  const id = useId();
  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => onOpenChange(!open)}
        className="focus-visible:ring-ring flex min-h-11 w-full items-center justify-between gap-4 rounded-sm text-left focus-visible:outline-none focus-visible:ring-2"
      >
        <span>
          {title}
          {description ? (
            <span className="text-body-sm text-outline mt-1 block font-sans">{description}</span>
          ) : null}
        </span>
        <ChevronDownIcon
          className={cn(
            'h-5 w-5 transition-transform motion-reduce:transition-none',
            open && 'rotate-180',
          )}
        />
      </button>
      <div id={id} hidden={!open} className="pt-6">
        {children}
      </div>
    </div>
  );
}

/** Dose, water, temperature, grind and time, with the ratio worked out as you type. */
export function BrewRecipeFields({ form, errors, onChange }: BrewFieldsProps) {
  const id = useId();
  const ratio = formRatio(form);
  const field = (name: keyof BrewFormValues) => ({
    value: form[name] as string,
    autoComplete: 'off',
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      onChange({ [name]: event.target.value }),
  });

  return (
    <div className="grid grid-cols-2 items-start gap-x-4 gap-y-6 sm:gap-x-6">
      <TextField
        label="Coffee"
        inputMode="decimal"
        trailing="g"
        error={errors.coffeeDoseGrams}
        {...field('coffeeDoseGrams')}
      />
      <TextField
        label="Water"
        inputMode="numeric"
        trailing="ml"
        error={errors.waterAmountMl}
        {...field('waterAmountMl')}
      />
      <p
        aria-live="polite"
        className="text-body-md text-muted-foreground border-border col-span-2 flex items-baseline justify-between border-y py-3"
      >
        Brew ratio
        <span className="font-display text-headline-sm text-primary font-normal">
          {ratio ?? (
            <span className="text-body-sm text-outline font-sans">Add coffee and water</span>
          )}
        </span>
      </p>
      <TextField
        label="Water temp"
        inputMode="numeric"
        trailing="°C"
        error={errors.waterTempCelsius}
        {...field('waterTempCelsius')}
      />
      <TextField label="Grind size" maxLength={GRIND_SIZE_MAX} {...field('grindSize')} />
      <fieldset
        className="col-span-2 min-w-0"
        aria-describedby={errors.brewTime ? `${id}-time-error` : undefined}
        data-invalid={errors.brewTime ? true : undefined}
      >
        <legend className="text-body-md text-foreground mb-2 font-medium">Brew time</legend>
        <div className="grid grid-cols-2 gap-4 sm:gap-6">
          <TextField
            label="Minutes"
            hideLabel
            inputMode="numeric"
            trailing="min"
            {...field('brewMinutes')}
          />
          <TextField
            label="Seconds"
            hideLabel
            inputMode="numeric"
            trailing="sec"
            {...field('brewSeconds')}
          />
        </div>
        {errors.brewTime ? (
          <p id={`${id}-time-error`} className="text-body-sm text-destructive mt-2">
            {errors.brewTime}
          </p>
        ) : null}
      </fieldset>
    </div>
  );
}
