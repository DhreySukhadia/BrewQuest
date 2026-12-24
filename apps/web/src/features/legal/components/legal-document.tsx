import React from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components';

export interface LegalSection {
  title: string;
  body: React.ReactNode;
}

export interface LegalDocumentProps {
  title: string;
  /** Closing words of the heading, set in italics. */
  accent: string;
  subtitle: string;
  sections: LegalSection[];
  /** The companion document, linked at the foot of the page. */
  related: { label: string; href: string };
}

const footLinkClass =
  'text-body-md text-foreground decoration-caramel focus-visible:ring-ring inline-flex min-h-11 items-center rounded-sm font-medium underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2';

/** Shared page for `/privacy` and `/terms`: an editorial heading over hairline-ruled sections. */
export function LegalDocument({ title, accent, subtitle, sections, related }: LegalDocumentProps) {
  return (
    <article>
      <PageHeader eyebrow="The fine print" title={title} accent={accent} subtitle={subtitle} />

      <div className="mt-12 md:mt-16">
        {sections.map((section) => (
          <section
            key={section.title}
            className="border-border/70 grid gap-3 border-t py-8 md:grid-cols-12 md:gap-8 md:py-10"
          >
            <h2 className="font-display text-headline-sm text-primary font-normal md:col-span-4">
              {section.title}
            </h2>
            <div className="text-body-lg text-muted-foreground space-y-4 md:col-span-8">
              {section.body}
            </div>
          </section>
        ))}
      </div>

      <nav
        aria-label="Continue"
        className="border-border/70 flex flex-col gap-x-8 gap-y-1 border-t pt-6 sm:flex-row sm:flex-wrap"
      >
        <Link href="/" className={footLinkClass}>
          Back to BrewQuest
        </Link>
        <Link href="/dashboard" className={footLinkClass}>
          Go to your dashboard
        </Link>
        <Link href={related.href} className={footLinkClass}>
          {related.label}
        </Link>
      </nav>
    </article>
  );
}
