import React from 'react';
import { Card, CoffeeInitial, type CoffeeRowCoffee, RatingDisplay, SpecList } from '@/components';
import { BREW_METHOD_LABELS } from '@/lib/brewquest-labels';
import { type BrewFormValues, formRatio } from '../lib/brew-form';
import { formatShortDateTime } from '../lib/format';

export interface BrewSummaryProps {
  coffee: CoffeeRowCoffee | null;
  form: BrewFormValues;
}

/** The entry as it will read in the journal, filling in beside the form on wide screens. */
export function BrewSummary({ coffee, form }: BrewSummaryProps) {
  const when = new Date(form.brewedAt);
  const notes = form.tastingNotes.trim();
  return (
    <Card variant="featured" className="p-6">
      <p className="text-label-sm text-accent uppercase">Your entry</p>
      <div className="mt-5 flex items-center gap-4">
        {coffee ? <CoffeeInitial name={coffee.name} /> : null}
        <div className="min-w-0">
          <p className="font-display text-headline-sm text-primary break-words font-normal">
            {coffee?.name ?? 'Choose a coffee to begin'}
          </p>
          {coffee?.roaster ? (
            <p className="text-body-sm text-outline">{coffee.roaster.name}</p>
          ) : null}
        </div>
      </div>
      <SpecList
        className="mt-6"
        items={[
          { label: 'Method', value: form.brewMethod && BREW_METHOD_LABELS[form.brewMethod].label },
          { label: 'Rating', value: form.rating && <RatingDisplay value={form.rating} /> },
          {
            label: 'When',
            value: Number.isNaN(when.getTime()) ? null : formatShortDateTime(when),
          },
          { label: 'Ratio', value: formRatio(form) },
        ]}
      />
      {notes ? (
        <blockquote className="font-display text-body-lg text-muted-foreground mt-5 line-clamp-4 break-words italic">
          “{notes}”
        </blockquote>
      ) : null}
    </Card>
  );
}
