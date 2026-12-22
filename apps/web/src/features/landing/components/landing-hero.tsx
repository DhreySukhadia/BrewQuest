import React from 'react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button-variants';
import { authLinks } from '@/components/layout/site-links';
import { heroContent, landingImages } from '../content';
import { ArrowRight, BeaniiGlyph } from './beanii-glyph';
import { EditorialImage } from './editorial-image';

/** Section 01 — The initiation. */
export function LandingHero() {
  const { overline, benefits, originMarker, specimenLog, beaniiNote } = heroContent;

  return (
    <section aria-labelledby="hero-title" className="relative">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-y-12 px-5 py-10 md:px-12 lg:grid-cols-12 lg:gap-x-8 lg:py-[4.5rem]">
        {/* Editorial narrative */}
        <div className="flex flex-col justify-between lg:col-span-6 lg:pr-6">
          <div>
            <p className="bg-muted text-label-sm text-accent mb-8 inline-flex items-center gap-2 rounded-full px-3 py-1 uppercase">
              <span aria-hidden className="bg-accent h-1.5 w-1.5 rounded-full" />
              {overline}
            </p>
            <h2
              id="hero-title"
              className="font-display text-display-mobile md:text-display text-primary mb-6 max-w-xl font-normal"
            >
              Your next great coffee starts with <em className="italic">curiosity.</em>
            </h2>
            <p className="text-body-lg text-muted-foreground mb-12 max-w-lg">
              BrewQuest learns your taste, remembers your brews, and helps you discover coffee in a
              more personal way. Handcrafted for the curious palate.
            </p>
            <div className="mb-16 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
              <Link
                href={authLinks.register.href}
                className={buttonVariants({
                  size: 'lg',
                  className: 'text-title-md group h-[3.25rem] rounded-sm px-7 font-medium',
                })}
              >
                Create your BrewQuest
                <ArrowRight className="transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
              <Link
                href={authLinks.login.href}
                className={buttonVariants({
                  variant: 'secondary',
                  size: 'lg',
                  className: 'text-title-md h-[3.25rem] rounded-sm px-6 font-medium',
                })}
              >
                Already have an account? Log in
              </Link>
            </div>
          </div>

          <div className="mt-auto">
            <div aria-hidden className="bg-border mb-4 h-px w-16" />
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
              <p className="font-display text-headline-sm text-accent font-normal italic">
                &ldquo;Every great coffee journey starts with one cup.&rdquo;
              </p>
              <span className="text-label-sm text-outline uppercase">Vol. I · The initiation</span>
            </div>
            <ul className="bg-card mt-6 grid grid-cols-1 gap-5 rounded-lg p-5 sm:grid-cols-3">
              {benefits.map((benefit, index) => (
                <li key={benefit.label}>
                  <span className="text-label-sm text-outline block uppercase">0{index + 1}</span>
                  <span className="font-display text-headline-sm text-primary block">
                    {benefit.label}
                  </span>
                  <span className="text-body-sm text-muted-foreground mt-1 block">
                    {benefit.detail}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Cinematic still life */}
        <div className="relative flex flex-col justify-center lg:col-span-6">
          <EditorialImage
            image={landingImages.hero}
            priority
            // A 16:9 photo in a 4:5 frame renders ~2.2× the frame width (object-cover).
            sizes="(min-width: 1024px) 112vw, 222vw"
            className="shadow-overlay aspect-[4/5] w-full rounded-lg sm:aspect-[3/4] lg:aspect-[4/5]"
          >
            <div
              aria-hidden
              className="from-primary/50 pointer-events-none absolute inset-0 bg-gradient-to-t via-transparent to-transparent"
            />
            <span className="bg-background/90 text-label-sm text-primary absolute right-4 top-4 rounded-full px-3.5 py-1.5 uppercase shadow-sm backdrop-blur-md">
              {originMarker}
            </span>
            <div className="bg-popover/90 absolute bottom-6 left-6 right-6 max-w-xs rounded-md px-4 py-3 shadow-sm backdrop-blur-md sm:right-auto">
              <p className="text-label-sm text-muted-foreground mb-1 flex items-center gap-2 uppercase">
                <span aria-hidden className="bg-accent-container h-2 w-2 rounded-full" />
                {specimenLog.label}
              </p>
              <p className="font-display text-headline-sm text-primary">{specimenLog.title}</p>
              <p className="text-body-sm text-accent mt-0.5">{specimenLog.detail}</p>
            </div>
          </EditorialImage>

          <figure className="z-10 mt-4 max-w-sm self-start sm:-mt-8 sm:ml-8 sm:self-auto lg:-ml-10">
            <div className="bg-secondary shadow-raised flex items-start gap-3 rounded-lg p-4">
              <BeaniiGlyph />
              <div className="flex-1">
                <figcaption className="flex items-center justify-between gap-3">
                  <span className="text-label-sm text-primary uppercase">Beanii companion</span>
                  <span className="text-label-sm text-outline uppercase">Example note</span>
                </figcaption>
                <blockquote className="text-body-md text-muted-foreground mt-1 italic">
                  &ldquo;{beaniiNote}&rdquo;
                </blockquote>
              </div>
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}
