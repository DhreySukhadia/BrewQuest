'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  AttributeChip,
  buttonVariants,
  CoffeeInitial,
  EmptyState,
  ErrorState,
  FormatBadge,
  LoadingState,
  PageHeader,
  PrivateBadge,
  RatingDisplay,
  SpecList,
  type SpecItem,
} from '@/components';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/ui/icons';
import type {
  AttributeCategory,
  BrewLog,
  Coffee,
  CoffeeAttributeSummary,
  Paginated,
} from '@/lib/api/types';
import {
  ATTRIBUTE_CATEGORY_LABELS,
  BREW_METHOD_LABELS,
  COFFEE_FORMAT_LABELS,
} from '@/lib/brewquest-labels';
import { ATTRIBUTE_CATEGORIES } from '../lib/discover-params';

export interface CoffeeDetailLayoutProps {
  coffee: Coffee;
  backHref: string;
  backLabel: string;
  eyebrow: string;
  secondaryActions?: React.ReactNode;
  attributes: readonly CoffeeAttributeSummary[];
  attributesLoading?: boolean;
  attributesError?: Error | null;
  onRetryAttributes?: () => void;
  logsData?: Paginated<BrewLog>;
  logsLoading?: boolean;
  logsError?: Error | null;
  onRetryLogs?: () => void;
}

const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

function formatBrewDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return DATE_FORMATTER.format(date);
}

export function CoffeeDetailLayout({
  coffee,
  backHref,
  backLabel,
  eyebrow,
  secondaryActions,
  attributes,
  attributesLoading = false,
  attributesError = null,
  onRetryAttributes,
  logsData,
  logsLoading = false,
  logsError = null,
  onRetryLogs,
}: CoffeeDetailLayoutProps) {
  const isCustom = coffee.source === 'USER_CUSTOM';
  const roasterText =
    coffee.roaster?.name ?? (isCustom ? 'Added by you' : 'Roaster not listed');
  const logHref = `/brew-log?coffeeId=${encodeURIComponent(coffee.id)}`;

  const specItems: SpecItem[] = useMemo(
    () => [
      { label: 'Roaster', value: coffee.roaster?.name },
      {
        label: 'Format',
        value: coffee.format ? COFFEE_FORMAT_LABELS[coffee.format].label : null,
      },
      { label: 'Origin', value: coffee.origin },
      { label: 'Region', value: coffee.region },
      { label: 'Farm', value: coffee.farm },
      { label: 'Altitude', value: coffee.altitude },
      { label: 'Variety', value: coffee.variety },
      { label: 'Processing', value: coffee.processing },
      { label: 'Roast', value: coffee.roast },
    ],
    [coffee],
  );

  const hasSpecs = specItems.some(
    ({ value }) =>
      value !== null &&
      value !== undefined &&
      !(typeof value === 'string' && value.trim() === ''),
  );

  const groupedAttributes = useMemo(() => {
    const groups = new Map<AttributeCategory, CoffeeAttributeSummary[]>();
    for (const attr of attributes) {
      const existing = groups.get(attr.category) ?? [];
      existing.push(attr);
      groups.set(attr.category, existing);
    }

    return ATTRIBUTE_CATEGORIES.filter((cat) => groups.has(cat)).map((category) => ({
      category,
      label: ATTRIBUTE_CATEGORY_LABELS[category].label,
      items: [...(groups.get(category) ?? [])].sort(
        (a, b) => (b.strength ?? -1) - (a.strength ?? -1) || a.name.localeCompare(b.name),
      ),
    }));
  }, [attributes]);

  const logs = logsData?.items ?? [];
  const totalLogs = logsData?.total ?? logs.length;

  return (
    <div className="space-y-8">
      <nav aria-label="Breadcrumb">
        <Link
          href={backHref}
          className="text-body-sm text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex items-center gap-1.5 rounded-sm py-1 transition-colors focus-visible:outline-none focus-visible:ring-2"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          <span>{backLabel}</span>
        </Link>
      </nav>

      {/* Header + prominent primary CTA above the responsive grid */}
      <header className="border-border border-b pb-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
          <CoffeeInitial name={coffee.name} size="lg" className="hidden sm:flex" />
          <CoffeeInitial name={coffee.name} size="md" className="flex sm:hidden" />

          <div className="min-w-0 flex-1">
            <PageHeader
              id="coffee-detail-title"
              as="h1"
              size="page"
              eyebrow={eyebrow}
              title={coffee.name}
              subtitle={
                <span className="inline-flex flex-wrap items-center gap-2.5">
                  <span>{roasterText}</span>
                  <FormatBadge format={coffee.format} />
                  {isCustom ? <PrivateBadge /> : null}
                </span>
              }
              actions={
                <>
                  <Link
                    href={logHref}
                    className={buttonVariants({ variant: 'primary', size: 'md' })}
                  >
                    Log this coffee
                  </Link>
                  {secondaryActions}
                </>
              }
            />
          </div>
        </div>
      </header>

      {/* Responsive two-column editorial split */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="space-y-10 lg:col-span-7">
          {/* Tasting Notes & Profile */}
          <section aria-labelledby="tasting-notes-heading" className="space-y-4">
            <h2
              id="tasting-notes-heading"
              className="font-display text-headline-sm text-primary font-normal"
            >
              Tasting notes &amp; profile
            </h2>

            {attributesError ? (
              <ErrorState
                error={attributesError}
                onRetry={onRetryAttributes}
                retrying={attributesLoading}
                as="h3"
                title="Could not load tasting notes"
              />
            ) : attributesLoading ? (
              <div className="flex flex-wrap gap-2" aria-busy="true">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <span key={idx} className="bg-muted h-8 w-24 animate-pulse rounded-sm" />
                ))}
              </div>
            ) : groupedAttributes.length === 0 ? (
              <p className="text-body-md text-muted-foreground">
                No tasting notes have been attached to this coffee yet.
              </p>
            ) : (
              <div className="space-y-4">
                {groupedAttributes.map((group) => (
                  <div key={group.category} className="space-y-2">
                    <h3 className="text-label-sm text-muted-foreground uppercase">
                      {group.label}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                      {group.items.map((attr) => (
                        <AttributeChip
                          key={attr.id}
                          variant="display"
                          label={
                            attr.strength !== null
                              ? `${attr.name} · ${attr.strength}/5`
                              : attr.name
                          }
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* User's Brew History for this coffee */}
          <section aria-labelledby="coffee-history-heading" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="coffee-history-heading"
                className="font-display text-headline-sm text-primary font-normal"
              >
                Your history with this coffee
              </h2>
              {totalLogs > logs.length ? (
                <span className="text-body-sm text-muted-foreground">
                  Showing {logs.length} most recent of {totalLogs} brews
                </span>
              ) : null}
            </div>

            {logsError ? (
              <ErrorState
                error={logsError}
                onRetry={onRetryLogs}
                retrying={logsLoading}
                as="h3"
                title="Could not load your brew history"
              />
            ) : logsLoading && !logsData ? (
              <LoadingState variant="rows" count={3} label="Loading your brew history" />
            ) : logs.length === 0 ? (
              <EmptyState
                as="h3"
                title="You haven’t brewed this coffee yet"
                description="Log your first cup to record your rating, brew method, and tasting impressions."
                action={
                  <Link
                    href={logHref}
                    className={buttonVariants({ variant: 'outline', size: 'md' })}
                  >
                    Log your first cup
                  </Link>
                }
              />
            ) : (
              <ul className="divide-border border-border divide-y border-y">
                {logs.map((log) => (
                  <li key={log.id}>
                    <Link
                      href={`/brew-log/${log.id}`}
                      className="hover:bg-muted/50 focus-visible:ring-ring group flex items-start justify-between gap-4 px-2 py-4 transition-colors focus-visible:outline-none focus-visible:ring-2"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <RatingDisplay value={log.rating} size="sm" />
                          <span className="text-body-md text-foreground font-medium">
                            {BREW_METHOD_LABELS[log.brewMethod].label}
                          </span>
                          <span className="text-body-sm text-muted-foreground">
                            {formatBrewDate(log.brewedAt)}
                          </span>
                        </div>
                        {log.tastingNotes ? (
                          <p className="text-body-sm text-muted-foreground line-clamp-2">
                            {log.tastingNotes}
                          </p>
                        ) : null}
                      </div>
                      <ChevronRightIcon className="text-muted-foreground group-hover:text-foreground mt-1 h-4 w-4 shrink-0 transition-colors" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Ruled SpecList panel */}
        {hasSpecs ? (
          <aside aria-labelledby="coffee-specs-heading" className="lg:col-span-5">
            <div className="border-border bg-card/70 rounded-md border p-5 sm:p-6">
              <h2
                id="coffee-specs-heading"
                className="font-display text-headline-sm text-primary mb-4 font-normal"
              >
                Coffee profile
              </h2>
              <SpecList items={specItems} />
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
