import React from 'react';
import Link from 'next/link';
import type { Coffee, CoffeeAttributeSummary, CoffeeWithAttributes } from '@/lib/api/types';
import { cn } from '@/lib/utils';
import { CheckIcon } from '../ui/icons';
import { AttributeChip } from './attribute-chip';
import { FormatBadge, PrivateBadge } from './coffee-badges';

/** The strongest attributes first; ones without a strength come last. */
export function topAttributes(
  attributes: readonly CoffeeAttributeSummary[],
  count: number,
): CoffeeAttributeSummary[] {
  return [...attributes].sort((a, b) => (b.strength ?? -1) - (a.strength ?? -1)).slice(0, count);
}

function roasterLine({ roaster, source }: Pick<Coffee, 'roaster' | 'source'>): string {
  return roaster?.name ?? (source === 'USER_CUSTOM' ? 'Added by you' : 'Roaster not listed');
}

export interface CoffeeInitialProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark';
  className?: string;
}

const TILE_SIZES = {
  sm: 'h-11 w-11 text-headline-sm',
  md: 'h-14 w-14 text-headline-md',
  lg: 'h-24 w-24 text-headline-lg',
};

/** The coffee's first letter in place of a photo, which the catalog doesn't have. */
export function CoffeeInitial({
  name,
  size = 'md',
  tone = 'light',
  className,
}: CoffeeInitialProps) {
  return (
    <span
      aria-hidden
      className={cn(
        'font-display flex shrink-0 select-none items-center justify-center rounded-sm border border-b-2 font-normal uppercase italic',
        tone === 'dark'
          ? 'border-primary-foreground/20 bg-primary-foreground/10 text-primary-foreground'
          : 'border-border bg-popover text-accent',
        // After the border colour above, which would otherwise replace it.
        'border-b-caramel',
        TILE_SIZES[size],
        className,
      )}
    >
      {Array.from(name.trim())[0] ?? '·'}
    </span>
  );
}

export interface CoffeeCardProps {
  coffee: CoffeeWithAttributes;
  /** Makes the whole card a link. Private coffees need their own route, so it isn't guessed. */
  href?: string;
  /** Most attribute chips to show. */
  maxAttributes?: number;
  /** `dark` is the espresso card, for one featured coffee such as the stretch pick. */
  tone?: 'light' | 'dark';
  as?: 'h2' | 'h3' | 'h4';
  /** Under a hairline at the bottom, e.g. a `ReasonList`. Its links and buttons stay clickable. */
  footer?: React.ReactNode;
  className?: string;
}

export function CoffeeCard({
  coffee,
  href,
  maxAttributes = 3,
  tone = 'light',
  as: Heading = 'h3',
  footer,
  className,
}: CoffeeCardProps) {
  const dark = tone === 'dark';
  const attributes = topAttributes(coffee.attributes, maxAttributes);
  const place = [coffee.region, coffee.origin].filter(Boolean).join(', ');

  return (
    <article
      className={cn(
        'relative flex h-full flex-col rounded-lg border p-6',
        dark
          ? 'bg-primary-container text-primary-foreground border-transparent'
          : 'bg-card border-border',
        href && 'transition-[border-color,box-shadow] duration-300',
        href && (dark ? 'hover:shadow-overlay' : 'hover:border-outline/50 hover:shadow-raised'),
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <CoffeeInitial name={coffee.name} tone={tone} />
        <div className="flex flex-wrap justify-end gap-2">
          {coffee.source === 'USER_CUSTOM' ? <PrivateBadge tone={tone} /> : null}
          <FormatBadge format={coffee.format} tone={tone} />
        </div>
      </div>

      <p className={cn('text-body-sm mt-6', dark ? 'text-primary-foreground/75' : 'text-outline')}>
        {roasterLine(coffee)}
      </p>
      <Heading
        className={cn(
          'font-display text-headline-sm mt-1 break-words font-normal',
          !dark && 'text-primary',
        )}
      >
        {href ? (
          <Link
            href={href}
            className={cn(
              'outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-inset',
              dark ? 'after:ring-accent-container' : 'after:ring-ring',
            )}
          >
            {coffee.name}
          </Link>
        ) : (
          coffee.name
        )}
      </Heading>
      {place ? (
        <p
          className={cn(
            'text-body-sm mt-1',
            dark ? 'text-primary-foreground/75' : 'text-muted-foreground',
          )}
        >
          {place}
        </p>
      ) : null}

      {attributes.length > 0 ? (
        <ul aria-label="Taste" className="mt-auto flex flex-wrap gap-2 pt-6">
          {attributes.map(({ id, name }) => (
            <li key={id} className="flex">
              <AttributeChip label={name} tone={tone} />
            </li>
          ))}
        </ul>
      ) : null}

      {footer ? (
        <div
          className={cn(
            // Lets clicks through to the card's link, except on the footer's own controls.
            'pointer-events-none relative mt-6 border-t pt-5 [&_a]:pointer-events-auto [&_button]:pointer-events-auto',
            dark ? 'border-primary-foreground/20' : 'border-border',
          )}
        >
          {footer}
        </div>
      ) : null}
    </article>
  );
}

/** Works for any coffee the API returns, including the short form inside a brew log. */
export type CoffeeRowCoffee = Pick<Coffee, 'id' | 'name' | 'format' | 'source' | 'roaster'>;

export interface CoffeeRowProps {
  coffee: CoffeeRowCoffee;
  /** Makes the row a link. */
  href?: string;
  /** Makes the row a toggle button, for pickers. Ignored when `href` is set. */
  onSelect?: () => void;
  selected?: boolean;
  /** Replaces the roaster line, e.g. "Pour-over · 12 June". */
  meta?: React.ReactNode;
  /** On the right, e.g. a `RatingDisplay`. Replaces the format badge. */
  trailing?: React.ReactNode;
  className?: string;
}

/** One coffee on one line. Put rows in a `<ul>` with `divide-y divide-border`. */
export function CoffeeRow({
  coffee,
  href,
  onSelect,
  selected = false,
  meta,
  trailing,
  className,
}: CoffeeRowProps) {
  const interactive = Boolean(href || onSelect);
  // The name carries the link or button, stretched over the whole row.
  const stretched =
    'text-left outline-none after:absolute after:inset-0 after:rounded-sm after:ring-ring focus-visible:after:ring-2 focus-visible:after:ring-inset';

  return (
    <div
      className={cn(
        'relative flex min-h-[4.25rem] items-center gap-4 rounded-sm px-3 py-3 transition-colors',
        interactive && 'hover:bg-secondary/70',
        selected && 'bg-secondary',
        className,
      )}
    >
      <CoffeeInitial name={coffee.name} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="text-title-md text-primary break-words">
          {href ? (
            <Link href={href} className={stretched}>
              {coffee.name}
            </Link>
          ) : onSelect ? (
            <button type="button" aria-pressed={selected} onClick={onSelect} className={stretched}>
              {coffee.name}
            </button>
          ) : (
            coffee.name
          )}
        </p>
        <p className="text-body-sm text-outline">{meta ?? roasterLine(coffee)}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-2">
        {coffee.source === 'USER_CUSTOM' ? <PrivateBadge /> : null}
        {trailing ?? <FormatBadge format={coffee.format} />}
      </div>
      {selected ? <CheckIcon className="text-accent h-5 w-5" /> : null}
    </div>
  );
}
