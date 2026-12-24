import React from 'react';
import { cn } from '@/lib/utils';
import { landingImages, passportContent } from '../content';
import { EditorialImage } from './editorial-image';
import { SectionIntro } from './section-intro';

const tilt = ['-rotate-2', 'rotate-1', '-rotate-1', 'rotate-2', 'rotate-0', '-rotate-2'];

/** Section 08 — Coffee Passport teaser (presentational; the live one is at /passport). */
export function CoffeePassportTeaser() {
  return (
    <section id="passport" aria-labelledby="passport-title" className="bg-card scroll-mt-20">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-16 px-5 py-24 md:px-12 lg:grid-cols-12 lg:gap-8 lg:py-32">
        <div className="lg:col-span-5">
          <p className="bg-accent-container text-label-sm text-primary mb-6 inline-flex rounded-sm px-2.5 py-1 uppercase">
            {passportContent.status} · Fills as you brew
          </p>
          <SectionIntro
            id="passport-title"
            overline="Chapter 08 — The coffee passport"
            title={
              <>
                Every discovery deserves <em className="italic">a place in your story.</em>
              </>
            }
            lede={passportContent.description}
          />
          <EditorialImage
            image={landingImages.passport}
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="mt-10 aspect-[4/3] rounded-lg"
          />
        </div>

        <figure className="lg:col-span-6 lg:col-start-7">
          <div className="bg-popover border-border shadow-raised rounded-lg border p-6 sm:p-10">
            <div className="border-border flex items-baseline justify-between border-b pb-4">
              <p className="font-display text-headline-sm text-primary">Coffee Passport</p>
              <p className="text-label-sm text-outline uppercase">Preview</p>
            </div>
            <ul className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3">
              {passportContent.stamps.map((stamp, index) => (
                <li
                  key={stamp.origin}
                  className={cn(
                    'border-accent/40 flex aspect-square flex-col items-center justify-center rounded-md border border-dashed p-3 text-center',
                    tilt[index % tilt.length],
                  )}
                >
                  <span className="text-label-sm text-outline uppercase">{stamp.region}</span>
                  <span className="font-display text-headline-sm text-primary mt-1">
                    {stamp.origin}
                  </span>
                  <span className="font-display text-body-sm text-accent mt-1 italic">
                    {stamp.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <figcaption className="text-body-sm text-outline mt-4">
            Illustrative entries. Yours fills with the coffees, roasters and badges you collect.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
