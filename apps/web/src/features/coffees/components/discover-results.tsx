'use client';

import React from 'react';
import {
  Button,
  CoffeeCard,
  EmptyState,
  ErrorState,
  LoadingState,
  Pagination,
} from '@/components';
import type { CoffeeWithAttributes, Paginated } from '@/lib/api/types';

export interface DiscoverResultsProps {
  data: Paginated<CoffeeWithAttributes> | undefined;
  loading: boolean;
  error: Error | null;
  hasActiveFilters: boolean;
  onRetry: () => void;
  onClearFilters: () => void;
  onPageChange: (page: number) => void;
}

function formatResultSummary(data: Paginated<CoffeeWithAttributes>): string {
  const { total, page, limit, items } = data;
  if (total === 0) {
    return 'No verified coffees found';
  }
  if (total <= limit && page === 1) {
    return `Showing ${total} verified ${total === 1 ? 'coffee' : 'coffees'}`;
  }
  const start = (page - 1) * limit + 1;
  const end = Math.min(total, start + items.length - 1);
  return `Showing ${start}–${end} of ${total} verified coffees`;
}

export function DiscoverResults({
  data,
  loading,
  error,
  hasActiveFilters,
  onRetry,
  onClearFilters,
  onPageChange,
}: DiscoverResultsProps) {
  if (loading && !data) {
    return (
      <section aria-label="Search results" className="space-y-5">
        <div className="bg-muted h-5 w-48 animate-pulse rounded-sm" />
        <LoadingState variant="cards" count={6} label="Loading verified coffees" />
      </section>
    );
  }

  if (error && !data) {
    return (
      <section aria-label="Search results">
        <ErrorState
          error={error}
          onRetry={onRetry}
          retrying={loading}
          title="Could not load coffees"
          description="We could not reach the verified coffee shelf right now."
        />
      </section>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <section aria-label="Search results" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-body-sm text-muted-foreground" aria-live="polite">
          {formatResultSummary(data)}
        </p>
        {loading ? (
          <span className="text-label-sm text-muted-foreground uppercase">Updating…</span>
        ) : null}
      </div>

      {error ? (
        <ErrorState
          error={error}
          onRetry={onRetry}
          retrying={loading}
          title="Could not refresh results"
        />
      ) : data.items.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'No coffees match those filters' : 'No verified coffees yet'}
          description={
            hasActiveFilters
              ? 'Try another flavour note, switch coffee format, or clear your current filters.'
              : 'Verified coffees from BrewQuest roasters will appear here once published.'
          }
          action={
            hasActiveFilters ? (
              <Button type="button" variant="outline" size="md" onClick={onClearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div
            className={`grid grid-cols-1 gap-5 transition-opacity duration-200 sm:grid-cols-2 lg:grid-cols-3 ${
              loading ? 'opacity-60' : 'opacity-100'
            }`}
          >
            {data.items.map((coffee) => (
              <CoffeeCard key={coffee.id} coffee={coffee} href={`/coffees/${coffee.id}`} />
            ))}
          </div>

          {data.total > data.limit ? (
            <Pagination
              page={data.page}
              limit={data.limit}
              total={data.total}
              onPageChange={onPageChange}
              label="Coffee catalogue pagination"
            />
          ) : null}
        </>
      )}
    </section>
  );
}
