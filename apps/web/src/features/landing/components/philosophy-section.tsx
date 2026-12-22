import React from 'react';
import { landingImages, philosophyContent } from '../content';
import { EditorialImage } from './editorial-image';
import { SectionIntro } from './section-intro';

/** Section 02 — The BrewQuest philosophy. */
export function PhilosophySection() {
  return (
    <section id="about" aria-labelledby="about-title" className="bg-card scroll-mt-20">
      <div className="mx-auto max-w-7xl px-5 py-24 md:px-12 lg:py-32">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-8">
          <EditorialImage
            image={landingImages.philosophy}
            // A 16:9 photo in a 4:5 frame renders ~2.2× the frame width (object-cover).
            sizes="(min-width: 1024px) 75vw, 222vw"
            className="order-2 aspect-[4/5] rounded-lg lg:order-1 lg:col-span-5"
          />
          <div className="order-1 lg:order-2 lg:col-span-6 lg:col-start-7">
            <SectionIntro
              id="about-title"
              overline="Chapter 02 — The philosophy"
              title={
                <>
                  Coffee is more than a cup. <em className="italic">It&apos;s a journey.</em>
                </>
              }
            />
            <div className="text-body-lg text-muted-foreground mt-8 max-w-xl space-y-6">
              {philosophyContent.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 24)}>{paragraph}</p>
              ))}
            </div>
          </div>
        </div>

        <dl className="border-border mt-20 grid grid-cols-1 border-t sm:grid-cols-2 lg:grid-cols-5">
          {philosophyContent.complexities.map((item, index) => (
            <div
              key={item.term}
              className="border-border border-b py-6 sm:pr-6 lg:border-b-0 lg:border-r lg:px-6 lg:first:pl-0 lg:last:border-r-0"
            >
              <dt className="flex items-baseline gap-3">
                <span className="text-label-sm text-outline">0{index + 1}</span>
                <span className="font-display text-headline-sm text-primary">{item.term}</span>
              </dt>
              <dd className="text-body-sm text-muted-foreground mt-2">{item.note}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
