import React from 'react';
import { cn } from '@/lib/utils';

export interface PageHeaderProps {
  /** Small uppercase marker above the heading. */
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  /** Closing words of the heading, set in italics after `title`. */
  accent?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Buttons or links, on the right from tablet width up. */
  actions?: React.ReactNode;
  /** `page` for the one h1 on a screen, `section` for the headings below it. */
  size?: 'page' | 'section';
  /** Heading level. Defaults to h1 for `page` and h2 for `section`. */
  as?: 'h1' | 'h2' | 'h3';
  tone?: 'light' | 'dark';
  /** Goes on the heading, for `aria-labelledby`. */
  id?: string;
  className?: string;
}

/** Heading block for screens and their sections, in the style of the landing page's intros. */
export function PageHeader({
  eyebrow,
  title,
  accent,
  subtitle,
  actions,
  size = 'page',
  as,
  tone = 'light',
  id,
  className,
}: PageHeaderProps) {
  const isPage = size === 'page';
  const dark = tone === 'dark';
  const Heading = as ?? (isPage ? 'h1' : 'h2');

  return (
    <div
      className={cn(
        'flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-10',
        className,
      )}
    >
      <div className="min-w-0 max-w-2xl">
        {eyebrow ? (
          <p
            className={cn(
              'text-label-sm inline-flex items-center gap-2 uppercase',
              isPage ? 'mb-4' : 'mb-3',
              dark ? 'text-accent-container' : 'text-accent',
            )}
          >
            <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
            {eyebrow}
          </p>
        ) : null}
        <Heading
          id={id}
          className={cn(
            'font-display break-words font-normal',
            isPage ? 'text-headline-lg-mobile md:text-headline-lg' : 'text-headline-md',
            dark ? 'text-primary-foreground' : 'text-primary',
          )}
        >
          {title}
          {accent ? <em className="italic"> {accent}</em> : null}
        </Heading>
        {subtitle ? (
          <p
            className={cn(
              isPage ? 'text-body-lg mt-4' : 'text-body-md mt-2',
              dark ? 'text-primary-foreground/75' : 'text-muted-foreground',
            )}
          >
            {subtitle}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div> : null}
    </div>
  );
}
