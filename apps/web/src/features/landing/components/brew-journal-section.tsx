import React from 'react';
import { journalContent } from '../content';
import { SectionIntro } from './section-intro';

function Rating({ value, outOf = 5 }: { value: number; outOf?: number }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="sr-only">
        Rated {value} out of {outOf}
      </span>
      {Array.from({ length: outOf }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className={
            i < value ? 'bg-accent h-2 w-2 rounded-full' : 'bg-border h-2 w-2 rounded-full'
          }
        />
      ))}
    </span>
  );
}

/** Section 05 — Brew journal. */
export function BrewJournalSection() {
  const { features, sampleEntry: entry } = journalContent;

  return (
    <section id="journal" aria-labelledby="journal-title" className="scroll-mt-20">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-16 px-5 py-24 md:px-12 lg:grid-cols-12 lg:gap-8 lg:py-32">
        <figure className="order-2 lg:order-1 lg:col-span-6">
          <article
            aria-label={entry.label}
            className="bg-popover border-border shadow-raised relative rounded-lg border p-6 sm:p-10"
          >
            <div aria-hidden className="bg-accent-container absolute left-0 top-10 h-16 w-1" />
            <header className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-label-sm text-outline uppercase">
                  {entry.when} · {entry.method}
                </p>
                <h3 className="font-display text-headline-md text-primary mt-2">{entry.coffee}</h3>
                <p className="text-body-sm text-accent">{entry.origin}</p>
              </div>
              <span className="border-border text-label-sm text-muted-foreground rounded-sm border px-2.5 py-1 uppercase">
                {entry.label}
              </span>
            </header>

            <dl className="divide-border border-border mt-8 divide-y border-y">
              {entry.parameters.map((param) => (
                <div key={param.label} className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-body-sm text-outline">{param.label}</dt>
                  <dd className="font-display text-body-lg text-primary">{param.value}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-body-sm text-outline">Overall</dt>
                <dd>
                  <Rating value={entry.rating} />
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-2">
              {entry.tasting.map((note) => (
                <span
                  key={note}
                  className="bg-secondary border-border text-label-md text-muted-foreground rounded-sm border px-2.5 py-1 uppercase"
                >
                  {note}
                </span>
              ))}
            </div>

            <blockquote className="font-display text-headline-sm text-muted-foreground mt-6 font-normal italic">
              &ldquo;{entry.note}&rdquo;
            </blockquote>
          </article>
          <figcaption className="text-body-sm text-outline mt-4">
            A sample entry for illustration — not connected to any journal.
          </figcaption>
        </figure>

        <div className="order-1 lg:order-2 lg:col-span-5 lg:col-start-8">
          <SectionIntro
            id="journal-title"
            overline="Chapter 05 — The brew journal"
            title={
              <>
                Every cup is <em className="italic">worth remembering.</em>
              </>
            }
            lede="Your Brew Journal keeps the details that make a great cup repeatable — and the impressions that make it yours."
          />
          <ul className="mt-10 space-y-4">
            {features.map((feature) => (
              <li key={feature} className="text-body-lg text-primary flex items-baseline gap-4">
                <span aria-hidden className="bg-accent mt-2 h-px w-6 shrink-0" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
