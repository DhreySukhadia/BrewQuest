import React from 'react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button-variants';
import { authLinks } from '@/components/layout/site-links';
import { ArrowRight } from './beanii-glyph';

/** Section 09 — Final call to action. */
export function LandingCta() {
  return (
    <section
      id="join"
      aria-labelledby="join-title"
      className="bg-primary-container text-primary-foreground scroll-mt-20"
    >
      <div className="mx-auto max-w-7xl px-5 py-24 text-center md:px-12 lg:py-32">
        <p className="text-label-sm text-accent-container uppercase">Chapter 09 — Begin</p>
        <h2
          id="join-title"
          className="font-display text-display-mobile md:text-display mx-auto mt-6 max-w-3xl font-normal"
        >
          Your coffee journey <em className="italic">is waiting.</em>
        </h2>
        <p className="text-body-lg text-primary-foreground/75 mx-auto mt-6 max-w-xl">
          Create your BrewQuest and start discovering coffee that feels like it was chosen for you.
        </p>
        <div className="mt-12 flex flex-col items-stretch justify-center gap-4 sm:flex-row sm:items-center">
          <Link
            href={authLinks.register.href}
            className={buttonVariants({
              size: 'lg',
              className:
                'bg-primary-foreground text-primary-container hover:bg-secondary text-title-md group h-[3.25rem] rounded-sm px-7 font-medium',
            })}
          >
            Create your BrewQuest
            <ArrowRight className="transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
          <Link
            href={authLinks.login.href}
            className="text-title-md text-primary-foreground/80 hover:text-primary-foreground decoration-accent-container inline-flex h-[3.25rem] items-center justify-center px-4 font-medium underline underline-offset-4 transition-colors"
          >
            Already have an account? Log in
          </Link>
        </div>
      </div>
    </section>
  );
}
