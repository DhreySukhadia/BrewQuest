import React from 'react';
import { beaniiContent, landingImages } from '../content';
import { BeaniiGlyph } from './beanii-glyph';
import { EditorialImage } from './editorial-image';
import { SectionIntro } from './section-intro';

/** Section 06 — Meet Beanii. */
export function BeaniiSection() {
  return (
    <section
      id="beanii"
      aria-labelledby="beanii-title"
      className="bg-primary-container text-primary-foreground scroll-mt-20"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-16 px-5 py-24 md:px-12 lg:grid-cols-12 lg:gap-8 lg:py-32">
        <div className="lg:col-span-5">
          <SectionIntro
            id="beanii-title"
            tone="dark"
            overline="Chapter 06 — Meet Beanii"
            title={
              <>
                A little companion for your <em className="italic">coffee adventures.</em>
              </>
            }
            lede={beaniiContent.intro}
          />

          <EditorialImage
            image={landingImages.beanii}
            // Zoomed 1.9× into the character sheet, so the source renders ~1.9× the frame width.
            sizes="(min-width: 640px) 46rem, 170vw"
            className="shadow-overlay mt-12 aspect-square w-full max-w-sm rounded-lg bg-[#f3e6d8]"
          />
        </div>

        <div className="lg:col-span-6 lg:col-start-7">
          <p className="text-label-sm text-primary-foreground/60 uppercase">
            Moments with Beanii · examples
          </p>
          <ul className="mt-6 space-y-4">
            {beaniiContent.moments.map((moment, index) => (
              <li
                key={moment.kind}
                className={
                  index % 2 === 1
                    ? 'bg-primary-foreground/[0.06] flex items-start gap-4 rounded-lg p-5 sm:ml-12'
                    : 'bg-primary-foreground/[0.06] flex items-start gap-4 rounded-lg p-5'
                }
              >
                <BeaniiGlyph className="bg-accent-container text-primary-container h-9 w-9" />
                <div>
                  <p className="text-label-sm text-accent-container uppercase">{moment.kind}</p>
                  <p className="font-display text-headline-sm text-primary-foreground mt-1 font-normal">
                    &ldquo;{moment.message}&rdquo;
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-body-md text-primary-foreground/70 mt-8 max-w-md">
            Beanii is not a chatbot. It appears at the right moments — greeting you, sharing a tip,
            or celebrating something new you discovered.
          </p>
        </div>
      </div>
    </section>
  );
}
