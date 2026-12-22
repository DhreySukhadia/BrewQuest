import React from 'react';
import { cn } from '@/lib/utils';
import { coffeePersonas, type CoffeePersona } from '../content';
import { SectionIntro } from './section-intro';

const tones: Record<
  CoffeePersona['tone'],
  { surface: string; text: string; muted: string; rule: string }
> = {
  cream: {
    surface: 'bg-card border border-border',
    text: 'text-primary',
    muted: 'text-muted-foreground',
    rule: 'bg-border',
  },
  blush: {
    surface: 'bg-accent-container',
    text: 'text-primary',
    muted: 'text-primary/70',
    rule: 'bg-primary/20',
  },
  linen: {
    surface: 'bg-secondary',
    text: 'text-primary',
    muted: 'text-muted-foreground',
    rule: 'bg-border',
  },
  espresso: {
    surface: 'bg-primary-container',
    text: 'text-primary-foreground',
    muted: 'text-primary-foreground/70',
    rule: 'bg-primary-foreground/20',
  },
};

/**
 * Staggered 7/5 · 5/7 editorial grid so each persona reads as its own experience.
 * Offsets only push cards down (never negative), so a card can't overlap the row above.
 */
const layout = [
  'lg:col-span-7',
  'lg:col-span-5 lg:mt-16',
  'lg:col-span-5',
  'lg:col-span-7 lg:mt-16',
];

/** Section 07 — Find your coffee experience. */
export function CoffeePersonasSection() {
  return (
    <section id="experience" aria-labelledby="experience-title" className="scroll-mt-20">
      <div className="mx-auto max-w-7xl px-5 py-24 md:px-12 lg:py-32">
        <SectionIntro
          id="experience-title"
          overline="Chapter 07 — Your coffee experience"
          title={
            <>
              You don&apos;t need to be an expert <em className="italic">to belong here.</em>
            </>
          }
          lede="Wherever your coffee story begins, BrewQuest meets you there — and grows with you."
        />

        <ul className="mt-16 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {coffeePersonas.map((persona, index) => {
            const tone = tones[persona.tone];
            return (
              <li
                key={persona.name}
                className={cn(
                  'flex min-h-[20rem] flex-col justify-between rounded-lg p-8 sm:p-10',
                  tone.surface,
                  layout[index],
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-6">
                    <p className={cn('text-label-sm uppercase', tone.muted)}>{persona.tagline}</p>
                    <span
                      aria-hidden
                      className={cn(
                        'font-display text-display italic leading-none opacity-30',
                        tone.text,
                      )}
                    >
                      {persona.numeral}
                    </span>
                  </div>
                  <h3 className={cn('font-display text-headline-md mt-2', tone.text)}>
                    {persona.name}
                  </h3>
                  <p className={cn('text-body-md mt-4 max-w-md', tone.muted)}>
                    {persona.description}
                  </p>
                </div>
                <div className="mt-10">
                  <div aria-hidden className={cn('mb-4 h-px w-12', tone.rule)} />
                  <p className={cn('text-label-sm uppercase', tone.muted)}>Signature cup</p>
                  <p
                    className={cn(
                      'font-display text-headline-sm mt-1 font-normal italic',
                      tone.text,
                    )}
                  >
                    {persona.signatureCup}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
