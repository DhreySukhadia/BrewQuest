import React from 'react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { SampleCoffee } from '../content';
import { EditorialImage } from './editorial-image';

export interface CoffeePreviewCardProps {
  coffee: SampleCoffee;
  className?: string;
}

/** Presentational coffee card (Stitch "Coffee Profile" card): photo, Garamond title, spec rows, notes. */
export function CoffeePreviewCard({ coffee, className }: CoffeePreviewCardProps) {
  return (
    <Card className={cn('bg-card flex h-full flex-col rounded-lg shadow-none', className)}>
      <EditorialImage
        image={coffee.image}
        // Card images may be zoomed crops, so request roughly twice the rendered width.
        sizes="(min-width: 1024px) 50vw, 100vw"
        className="aspect-[4/3]"
      />
      <div className="flex flex-1 flex-col p-6">
        <p className="text-label-sm text-outline uppercase">{coffee.origin}</p>
        <h3 className="font-display text-headline-sm text-primary mt-2">{coffee.name}</h3>
        <dl className="divide-border border-border mt-5 divide-y border-y">
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-body-sm text-outline">Roast</dt>
            <dd className="font-display text-body-lg text-primary text-right">{coffee.roast}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-body-sm text-outline">Brew with</dt>
            <dd className="font-display text-body-lg text-primary text-right">
              {coffee.brewMethod}
            </dd>
          </div>
        </dl>
        <ul aria-label="Flavour notes" className="mt-5 flex flex-wrap gap-2">
          {coffee.notes.map((note) => (
            <li
              key={note}
              className="bg-secondary border-border text-label-md text-muted-foreground rounded-sm border px-2.5 py-1 uppercase"
            >
              {note}
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
