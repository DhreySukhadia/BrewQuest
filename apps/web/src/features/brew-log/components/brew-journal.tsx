'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import {
  Button,
  EmptyState,
  ErrorState,
  FormatBadge,
  LoadingState,
  PageHeader,
  Pagination,
  PrivateBadge,
  RatingDisplay,
  Select,
} from '@/components';
import { brewLogsApi } from '@/lib/api';
import type { BrewLog, BrewMethod } from '@/lib/api/types';
import { BREW_METHOD_LABELS, labelOptions } from '@/lib/brewquest-labels';
import { useApiQuery } from '@/lib/hooks/use-api-query';
import { coffeeHref, formatBrewDate } from '../lib/format';

const LIMIT = 10;
const METHOD_OPTIONS = labelOptions(BREW_METHOD_LABELS);

export interface BrewJournalProps {
  method: BrewMethod | null;
  page: number;
  version: number;
  onMethodChange: (method: BrewMethod | null) => void;
  onPageChange: (page: number) => void;
  /** Left out while the composer is already open. */
  onLogBrew?: () => void;
}

export function BrewJournal({
  method,
  page,
  version,
  onMethodChange,
  onPageChange,
  onLogBrew,
}: BrewJournalProps) {
  const { data, loading, error, refetch } = useApiQuery(
    ['brew-logs', method, page, version],
    (signal) =>
      brewLogsApi.list({ brewMethod: method ?? undefined, page, limit: LIMIT }, { signal }),
    { keepPreviousData: true },
  );

  // An old link, or deleting the last entry of the last page, can point past the end.
  const lastPage = data && !loading ? Math.max(1, Math.ceil(data.total / data.limit)) : null;
  useEffect(() => {
    if (lastPage !== null && page > lastPage) onPageChange(lastPage);
  }, [lastPage, page, onPageChange]);

  return (
    <section aria-labelledby="journal-heading">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        {/* Focused after a save, so it can be found again once the form has gone. */}
        <div id="journal-top" tabIndex={-1} className="scroll-mt-28 outline-none">
          <PageHeader id="journal-heading" size="section" title="Your journal" />
        </div>
        <div className="w-full sm:w-60">
          <Select
            label="Brew method"
            placeholder="All methods"
            options={METHOD_OPTIONS}
            value={method ?? ''}
            onChange={(event) => onMethodChange((event.target.value || null) as BrewMethod | null)}
          />
        </div>
      </div>

      <div className="mt-8">
        {error && !data ? (
          <ErrorState as="h3" error={error} onRetry={refetch} retrying={loading} />
        ) : !data ? (
          <LoadingState variant="rows" label="Loading your journal" />
        ) : data.total === 0 && method ? (
          <EmptyState
            as="h3"
            title={`Nothing brewed with ${BREW_METHOD_LABELS[method].label} yet`}
            action={
              <Button type="button" variant="outline" onClick={() => onMethodChange(null)}>
                Show all methods
              </Button>
            }
          />
        ) : data.total === 0 ? (
          <EmptyState
            as="h3"
            title="Your journal is waiting"
            description="Log a cup you enjoyed, or one you didn’t. A coffee, a method and a rating are enough."
            action={
              onLogBrew ? (
                <Button type="button" onClick={onLogBrew}>
                  Log your first cup
                </Button>
              ) : null
            }
          />
        ) : (
          <div className="space-y-8">
            <ul aria-busy={loading} className="divide-border border-border divide-y border-y">
              {data.items.map((log) => (
                <li key={log.id}>
                  <JournalEntry log={log} />
                </li>
              ))}
            </ul>
            <Pagination {...data} onPageChange={onPageChange} label="Journal pages" />
          </div>
        )}
      </div>
    </section>
  );
}

function JournalEntry({ log }: { log: BrewLog }) {
  const { coffee } = log;
  const linkClass =
    'focus-visible:ring-ring rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2';
  return (
    <article className="grid gap-x-8 gap-y-3 py-7 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <p className="text-label-sm text-outline uppercase">
          <time dateTime={log.brewedAt}>{formatBrewDate(log.brewedAt)}</time> ·{' '}
          {BREW_METHOD_LABELS[log.brewMethod].label}
        </p>
        <h3 className="font-display text-headline-sm text-primary mt-2 break-words font-normal">
          <Link
            href={coffeeHref(coffee)}
            // Taller than it looks: 44px to tap, without moving the lines around it.
            className={`-my-2.5 inline-block py-2.5 ${linkClass}`}
          >
            {coffee.name}
          </Link>
        </h3>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
          {coffee.roaster ? (
            <span className="text-body-sm text-muted-foreground">{coffee.roaster.name}</span>
          ) : null}
          <FormatBadge format={coffee.format} />
          {coffee.source === 'USER_CUSTOM' ? <PrivateBadge /> : null}
        </div>
        {log.tastingNotes ? (
          <blockquote className="font-display text-body-lg text-muted-foreground mt-4 line-clamp-2 max-w-2xl break-words italic">
            “{log.tastingNotes}”
          </blockquote>
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
        <RatingDisplay value={log.rating} size="md" />
        <Link
          href={`/brew-log/${log.id}`}
          aria-label={`Open entry: ${coffee.name}, ${formatBrewDate(log.brewedAt)}`}
          className={`text-body-md text-accent inline-flex min-h-11 items-center font-medium ${linkClass}`}
        >
          Open entry
        </Link>
      </div>
    </article>
  );
}
