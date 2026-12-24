import React from 'react';
import Link from 'next/link';
import { buttonVariants } from '@/components';

/** Shown until the taste questions have been answered or skipped once. */
export function OnboardingNudge() {
  return (
    <aside
      aria-labelledby="onboarding-nudge-heading"
      className="border-border border-l-caramel bg-card flex flex-col gap-4 rounded-lg border border-l-2 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <div>
        <h2
          id="onboarding-nudge-heading"
          className="font-display text-headline-sm text-primary font-normal"
        >
          Personalize your Coffee DNA
        </h2>
        <p className="text-body-md text-muted-foreground mt-1">
          Tell us what you like. It takes under a minute.
        </p>
      </div>
      <Link href="/onboarding" className={buttonVariants({ variant: 'outline' })}>
        Start with your taste
      </Link>
    </aside>
  );
}
