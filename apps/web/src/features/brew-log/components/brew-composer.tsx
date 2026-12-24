'use client';

import React, { useEffect, useRef } from 'react';
import { Button, Card, type CoffeeRowCoffee } from '@/components';
import { brewLogsApi } from '@/lib/api';
import { useBrewForm } from '../hooks/use-brew-form';
import { useBrewLogToasts } from '../hooks/use-brew-log-toasts';
import { emptyBrewForm, newLogDetails } from '../lib/brew-form';
import { BrewBasicsFields, BrewRecipeFields, Disclosure } from './brew-fields';
import { BrewSummary } from './brew-summary';
import { CoffeePicker } from './coffee-picker';
import { Step } from './step';

export interface BrewComposerProps {
  coffee: CoffeeRowCoffee | null;
  onCoffeeChange: (coffee: CoffeeRowCoffee | null) => void;
  coffeeLoading: boolean;
  /** Why the coffee named in the address could not be chosen. */
  coffeeNotice: string | null;
  onAddPrivateCoffee: () => void;
  onSaved: (options: { addAnother: boolean }) => void;
  onClose: () => void;
  version: number;
}

export function BrewComposer({
  coffee,
  onCoffeeChange,
  coffeeLoading,
  coffeeNotice,
  onAddPrivateCoffee,
  onSaved,
  onClose,
  version,
}: BrewComposerProps) {
  const brew = useBrewForm(emptyBrewForm);
  const showToasts = useBrewLogToasts();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => headingRef.current?.focus(), []);

  const { coffeeChosen } = brew;
  useEffect(() => {
    if (coffee) coffeeChosen(coffee);
  }, [coffee, coffeeChosen]);

  const submit = async (addAnother: boolean) => {
    if (brew.pending) return;
    const details = brew.check(coffee);
    const { brewMethod, rating } = brew.form;
    if (!details || !coffee || !brewMethod || rating === null) return;

    const result = await brew.save(() =>
      brewLogsApi.create({
        ...newLogDetails(brew.form, brew.initial, details),
        coffeeId: coffee.id,
        brewMethod,
        rating,
      }),
    );
    if (!result) return;
    showToasts('Brew saved', result);
    if (addAnother) {
      brew.reset();
      headingRef.current?.focus();
    }
    onSaved({ addAnother });
  };

  return (
    <section aria-labelledby="composer-heading">
      <div className="flex items-center justify-between gap-4">
        <h2
          id="composer-heading"
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-headline-md text-primary scroll-mt-28 font-normal outline-none"
        >
          Log a brew
        </h2>
        <Button type="button" variant="ghost" onClick={onClose} disabled={brew.pending}>
          Close
        </Button>
      </div>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-12">
        <form
          ref={brew.formRef}
          noValidate
          aria-labelledby="composer-heading"
          className="space-y-6 lg:col-span-8"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(false);
          }}
        >
          <Step
            number={1}
            title="What did you brew?"
            aside={
              coffee ? null : (
                <Button type="button" variant="ghost" onClick={onAddPrivateCoffee}>
                  + Add a private coffee
                </Button>
              )
            }
          >
            {coffeeNotice && !coffee ? (
              <p role="status" className="text-body-md text-muted-foreground mb-5">
                {coffeeNotice}
              </p>
            ) : null}
            <CoffeePicker
              coffee={coffee}
              onChange={onCoffeeChange}
              loading={coffeeLoading}
              error={brew.errors.coffee}
              version={version}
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
                <span className="font-display text-headline-sm text-primary font-normal">
                  Add the recipe
                </span>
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
              Save brew log
            </Button>
            <Button
              type="button"
              size="lg"
              variant="secondary"
              disabled={brew.pending}
              onClick={() => void submit(true)}
            >
              Save &amp; add another
            </Button>
          </div>
        </form>

        <aside aria-label="Summary" className="sticky top-28 hidden lg:col-span-4 lg:block">
          <BrewSummary coffee={coffee} form={brew.form} />
        </aside>
      </div>
    </section>
  );
}
