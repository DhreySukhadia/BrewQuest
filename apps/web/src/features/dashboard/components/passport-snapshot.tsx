import React from 'react';
import Link from 'next/link';
import { buttonVariants, Card, ErrorState, LoadingState, PageHeader } from '@/components';
import { SealIcon } from '@/components/ui/icons';
import { toProgressPercent } from '@/features/passport/lib/passport-helpers';
import type { PassportResponse } from '@/lib/api/types';
import type { UseApiQueryResult } from '@/lib/hooks/use-api-query';

export function PassportSnapshot({ query }: { query: UseApiQueryResult<PassportResponse> }) {
  const { data, loading, error, refetch } = query;

  return (
    <section aria-labelledby="passport-heading">
      <Card className="p-6 sm:p-7">
        <PageHeader
          id="passport-heading"
          size="section"
          eyebrow="Travel journal"
          title="Coffee Passport"
        />
        <div className="mt-6">
          {error && !data ? (
            <ErrorState
              as="h3"
              error={error}
              onRetry={refetch}
              retrying={loading}
              title="We couldn’t open your Passport"
            />
          ) : !data ? (
            <LoadingState variant="rows" count={2} label="Opening your Passport" />
          ) : (
            <PassportSummary passport={data} />
          )}
        </div>
      </Card>
    </section>
  );
}

function PassportSummary({ passport: { summary, badges } }: { passport: PassportResponse }) {
  const earned = badges.filter((badge) => badge.earned).length;
  return (
    <>
      <p className="text-body-md text-muted-foreground">
        <span className="font-display text-headline-lg-mobile text-primary">
          {summary.collected} / {summary.total}
        </span>{' '}
        verified coffees collected
      </p>
      <div
        role="progressbar"
        aria-label="Verified coffees collected"
        aria-valuemin={0}
        aria-valuemax={Math.max(summary.total, 1)}
        aria-valuenow={summary.collected}
        aria-valuetext={`${summary.collected} of ${summary.total}`}
        className="bg-muted mt-4 h-2 overflow-hidden rounded-full"
      >
        <div
          className="bg-accent h-full rounded-full"
          style={{ width: `${toProgressPercent(summary.collected, summary.total)}%` }}
        />
      </div>
      <p className="border-border text-body-md text-foreground mt-6 flex items-center gap-3 border-t pt-5">
        <SealIcon className="text-accent h-5 w-5" />
        {earned} of {badges.length} badges earned
      </p>
      <Link href="/passport" className={buttonVariants({ variant: 'outline', className: 'mt-6' })}>
        Open Passport
      </Link>
    </>
  );
}
