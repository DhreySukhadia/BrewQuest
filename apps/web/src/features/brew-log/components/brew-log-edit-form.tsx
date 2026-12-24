'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Button, Card, type CoffeeRowCoffee } from '@/components';
import { brewLogsApi } from '@/lib/api';
import type { BrewLog } from '@/lib/api/types';
import { useBrewForm } from '../hooks/use-brew-form';
import { useBrewLogToasts } from '../hooks/use-brew-log-toasts';
import { brewFormFromLog, changedFields } from '../lib/brew-form';
import { BrewBasicsFields, BrewRecipeFields, Disclosure } from './brew-fields';
import { CoffeePicker } from './coffee-picker';
import { Step } from './step';

export interface BrewLogEditFormProps {
  log: BrewLog;
  onSaved: (log: BrewLog) => void;
  onCancel: () => void;
}

export function BrewLogEditForm({ log, onSaved, onCancel }: BrewLogEditFormProps) {
  const brew = useBrewForm(() => brewFormFromLog(log));
  const [coffee, setCoffee] = useState<CoffeeRowCoffee | null>(log.coffee);
  const showToasts = useBrewLogToasts();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => headingRef.current?.focus(), []);

  const submit = async () => {
    if (brew.pending) return;
    const details = brew.check(coffee);
    if (!details || !coffee) return;

    const changes = changedFields(log, coffee.id, brew.form, details);
    if (Object.keys(changes).length === 0) return onCancel();

    const result = await brew.save(() => brewLogsApi.update(log.id, changes));
    if (!result) return;
    showToasts('Changes saved', result);
    onSaved(result.brewLog);
  };

  return (
    <form
      ref={brew.formRef}
      noValidate
      aria-labelledby="edit-heading"
      className="max-w-3xl space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <h2
        id="edit-heading"
        ref={headingRef}
        tabIndex={-1}
        className="font-display text-headline-md text-primary scroll-mt-28 font-normal outline-none"
      >
        Edit this entry
      </h2>

      <Step number={1} title="What did you brew?">
        <CoffeePicker
          coffee={coffee}
          error={brew.errors.coffee}
          onChange={(next) => {
            setCoffee(next);
            if (next) brew.coffeeChosen(next);
          }}
        />
      </Step>

      <Step number={2} title="How was it?">
        <BrewBasicsFields form={brew.form} errors={brew.errors} onChange={brew.change} />
      </Step>

      <Card className="p-5 sm:p-7">
        <Disclosure
          open={brew.recipeOpen}
          onOpenChange={brew.setRecipeOpen}
          title={
            <span className="font-display text-headline-sm text-primary font-normal">Recipe</span>
          }
          description="Optional: coffee, water, temperature, grind and time."
        >
          <BrewRecipeFields form={brew.form} errors={brew.errors} onChange={brew.change} />
        </Disclosure>
      </Card>

      {brew.saveError ? (
        <p
          role="alert"
          className="text-body-md text-destructive border-destructive border-l-2 pl-4"
        >
          {brew.saveError}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" size="lg" isLoading={brew.pending}>
          Save changes
        </Button>
        <Button
          type="button"
          size="lg"
          variant="secondary"
          onClick={onCancel}
          disabled={brew.pending}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
