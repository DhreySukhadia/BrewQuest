import React from 'react';
import Link from 'next/link';
import {
  buttonVariants,
  CoffeeRow,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  RatingDisplay,
} from '@/components';
import { brewLogHref } from '@/features/brew-log/lib/brew-log-params';
import { formatBrewDate } from '@/features/brew-log/lib/format';
import type { BrewLog, Paginated } from '@/lib/api/types';
import { BREW_METHOD_LABELS } from '@/lib/brewquest-labels';
import type { UseApiQueryResult } from '@/lib/hooks/use-api-query';
import { TextLink } from './text-link';

export function RecentBrews({ query }: { query: UseApiQueryResult<Paginated<BrewLog>> }) {
  const { data, loading, error, refetch } = query;
  const logs = data?.items ?? [];

  return (
    <section aria-labelledby="recent-heading">
      <PageHeader
        id="recent-heading"
        size="section"
        title="Recent brews"
        actions={logs.length > 0 ? <TextLink href="/brew-log">Open full journal</TextLink> : null}
      />
      <div className="mt-6">
        {error && !data ? (
          <ErrorState
            as="h3"
            error={error}
            onRetry={refetch}
            retrying={loading}
            title="We couldn’t load your recent brews"
          />
        ) : !data ? (
          <LoadingState variant="rows" count={3} label="Loading your recent brews" />
        ) : logs.length === 0 ? (
          <EmptyState
            as="h3"
            title="Your journal is waiting"
            description="A coffee, a method and a rating are enough to begin."
            action={
              <Link
                href={brewLogHref({ composing: true })}
                className={buttonVariants({ variant: 'outline' })}
              >
                Log your first cup
              </Link>
            }
          />
        ) : (
          <ul className="divide-border border-border divide-y border-y">
            {logs.map((log) => (
              <li key={log.id}>
                <CoffeeRow
                  coffee={log.coffee}
                  href={`/brew-log/${log.id}`}
                  meta={
                    <>
                      {BREW_METHOD_LABELS[log.brewMethod].label} ·{' '}
                      <time dateTime={log.brewedAt}>{formatBrewDate(log.brewedAt)}</time>
                    </>
                  }
                  trailing={<RatingDisplay value={log.rating} />}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
