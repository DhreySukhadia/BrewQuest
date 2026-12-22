import React from 'react';
import { cn } from '@/lib/utils';

export interface SectionIntroProps {
  /** Small uppercase chapter marker, e.g. "Chapter 02 — The philosophy". */
  overline: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  align?: 'left' | 'center';
  tone?: 'light' | 'dark';
  /** Heading level. Section headings are h2 by default. */
  as?: 'h1' | 'h2';
  id?: string;
  className?: string;
}

/** Editorial section heading: archival overline, Garamond headline and an optional lede. */
export function SectionIntro({
  overline,
  title,
  lede,
  align = 'left',
  tone = 'light',
  as: Heading = 'h2',
  id,
  className,
}: SectionIntroProps) {
  const dark = tone === 'dark';
  return (
    <div className={cn(align === 'center' && 'mx-auto text-center', 'max-w-2xl', className)}>
      <p
        className={cn(
          'text-label-sm mb-6 inline-flex items-center gap-2 uppercase',
          dark ? 'text-accent-container' : 'text-accent',
        )}
      >
        <span
          aria-hidden
          className={cn('h-1.5 w-1.5 rounded-full', dark ? 'bg-accent-container' : 'bg-accent')}
        />
        {overline}
      </p>
      <Heading
        id={id}
        className={cn(
          'font-display text-headline-lg-mobile md:text-headline-lg font-normal',
          dark ? 'text-primary-foreground' : 'text-primary',
        )}
      >
        {title}
      </Heading>
      {lede && (
        <p
          className={cn(
            'text-body-lg mt-6',
            dark ? 'text-primary-foreground/75' : 'text-muted-foreground',
          )}
        >
          {lede}
        </p>
      )}
    </div>
  );
}
