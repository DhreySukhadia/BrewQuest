import React from 'react';
import { coffeeDnaContent } from '../content';
import { FlavorProfileChart } from './flavor-profile-chart';
import { SectionIntro } from './section-intro';

const intensity = (value: number) =>
  value >= 0.75 ? 'Pronounced' : value >= 0.5 ? 'Balanced' : 'Gentle';

/** Section 03 — Coffee DNA. */
export function CoffeeDnaSection() {
  const { points, exampleProfile: profile } = coffeeDnaContent;
  const chartLabel = `Example flavour profile: ${profile.attributes
    .map((a) => `${a.label} ${intensity(a.value).toLowerCase()}`)
    .join(', ')}.`;

  return (
    <section id="coffee-dna" aria-labelledby="dna-title" className="scroll-mt-20">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-16 px-5 py-24 md:px-12 lg:grid-cols-12 lg:gap-8 lg:py-32">
        <div className="lg:col-span-5">
          <SectionIntro
            id="dna-title"
            overline="Chapter 03 — Coffee DNA"
            title={
              <>
                Every palate has a story. <em className="italic">Let&apos;s find yours.</em>
              </>
            }
            lede="Coffee DNA is the heart of BrewQuest: a personal taste profile that takes shape as you explore, brew and reflect."
          />
          <ol className="mt-12 space-y-8">
            {points.map((item, index) => (
              <li
                key={item.title}
                className="border-border grid grid-cols-[2.5rem_1fr] border-t pt-6"
              >
                <span className="font-display text-headline-sm text-accent italic">
                  {index + 1}.
                </span>
                <div>
                  <h3 className="text-title-lg text-primary font-sans">{item.title}</h3>
                  <p className="text-body-md text-muted-foreground mt-1">{item.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <figure className="lg:col-span-6 lg:col-start-7">
          <div className="bg-secondary border-border rounded-lg border p-6 sm:p-10">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-label-sm text-outline uppercase">Coffee DNA preview</p>
                <p className="font-display text-headline-md text-primary mt-1">{profile.name}</p>
              </div>
              <span className="border-border text-label-sm text-muted-foreground rounded-sm border px-2.5 py-1 uppercase">
                Illustrative example
              </span>
            </div>

            <FlavorProfileChart
              attributes={profile.attributes}
              label={chartLabel}
              className="mx-auto mt-6 max-w-sm"
            />

            <dl className="divide-border border-border mt-6 divide-y border-t">
              {profile.attributes.map((attribute) => (
                <div key={attribute.label} className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-body-sm text-outline">{attribute.label}</dt>
                  <dd className="flex items-center gap-3">
                    <span aria-hidden className="bg-muted block h-px w-20 sm:w-28">
                      <span
                        className="bg-accent block h-px"
                        style={{ width: `${Math.round(attribute.value * 100)}%` }}
                      />
                    </span>
                    <span className="font-display text-body-lg text-primary w-24 text-right">
                      {intensity(attribute.value)}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="text-label-sm text-outline mr-1 uppercase">Leaning toward</span>
              {profile.leaningToward.map((note) => (
                <span
                  key={note}
                  className="bg-card border-border text-label-md text-muted-foreground rounded-sm border px-2.5 py-1 uppercase"
                >
                  {note}
                </span>
              ))}
            </div>
          </div>
          <figcaption className="text-body-sm text-outline mt-4">
            An example of how a Coffee DNA profile may look. Your own profile is built from your
            coffees and notes.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
