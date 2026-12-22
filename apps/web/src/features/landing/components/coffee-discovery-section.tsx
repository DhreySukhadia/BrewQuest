import React from 'react';
import { cn } from '@/lib/utils';
import { sampleCoffees } from '../content';
import { CoffeePreviewCard } from './coffee-preview-card';
import { SectionIntro } from './section-intro';

/** Section 04 — Coffee discovery. */
export function CoffeeDiscoverySection() {
  return (
    <section id="discover" aria-labelledby="discover-title" className="bg-card scroll-mt-20">
      <div className="mx-auto max-w-7xl px-5 py-24 md:px-12 lg:py-32">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end lg:gap-8">
          <SectionIntro
            id="discover-title"
            overline="Chapter 04 — Discovery"
            title={
              <>
                A world of coffee, <em className="italic">one discovery at a time.</em>
              </>
            }
            lede="Browse coffees by origin, roast and flavour. Every coffee is described in everyday words, so you can explore before you know the vocabulary."
            className="lg:col-span-7"
          />
          <aside
            aria-label="Plain-language example"
            className="border-accent bg-background rounded-sm border-l-2 p-5 lg:col-span-4 lg:col-start-9"
          >
            <p className="text-label-sm text-outline uppercase">In plain words</p>
            <p className="font-display text-body-lg text-primary mt-2">
              <span className="italic">Light roast</span> — roasted briefly, so it tastes brighter
              and fruitier. <span className="italic">Dark roast</span> — roasted longer, for rich,
              chocolatey depth.
            </p>
          </aside>
        </div>

        <ul className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {sampleCoffees.map((coffee, index) => (
            <li key={coffee.name} className={cn(index % 2 === 1 && 'lg:mt-12')}>
              <CoffeePreviewCard coffee={coffee} />
            </li>
          ))}
        </ul>
        <p className="text-body-sm text-outline mt-8">Sample coffees shown for illustration.</p>
      </div>
    </section>
  );
}
