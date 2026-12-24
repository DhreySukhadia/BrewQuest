'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  buttonVariants,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components';
import { brewLogsApi, coffeesApi } from '@/lib/api';
import { ApiError } from '@/lib/api-client';
import type { CoffeeAttributeSummary } from '@/lib/api/types';
import { useApiQuery } from '@/lib/hooks/use-api-query';
import { CoffeeDetailLayout } from './coffee-detail-view';

export interface PublicCoffeeDetailViewProps {
  coffeeId: string;
}

export function PublicCoffeeDetailView({ coffeeId }: PublicCoffeeDetailViewProps) {
  const coffeeResult = useApiQuery(
    ['coffees', 'detail', coffeeId],
    (signal) => coffeesApi.getById(coffeeId, { signal }),
  );

  const attributesResult = useApiQuery(
    ['coffees', 'attributes', coffeeId],
    (signal) => coffeesApi.getAttributes(coffeeId, { signal }),
  );

  const logsResult = useApiQuery(
    ['brew-logs', 'by-coffee', coffeeId, { limit: 10 }],
    (signal) => brewLogsApi.list({ coffeeId, limit: 10 }, { signal }),
  );

  const normalizedAttributes = useMemo<CoffeeAttributeSummary[]>(() => {
    if (!attributesResult.data) return [];
    return attributesResult.data.map((relation) => ({
      id: relation.attribute.id,
      name: relation.attribute.name,
      category: relation.attribute.category,
      strength: relation.strength,
    }));
  }, [attributesResult.data]);

  if (coffeeResult.loading && !coffeeResult.data) {
    return <LoadingState variant="detail" label="Loading coffee details" />;
  }

  if (coffeeResult.error instanceof ApiError && coffeeResult.error.status === 404) {
    return (
      <EmptyState
        as="h1"
        title="Coffee not in the public catalog"
        description="This coffee may have been withdrawn from the public shelf, or the link may be out of date."
        action={
          <Link
            href="/coffees"
            className={buttonVariants({ variant: 'primary', size: 'md' })}
          >
            Back to Discover
          </Link>
        }
      />
    );
  }

  if (coffeeResult.error || !coffeeResult.data) {
    return (
      <ErrorState
        as="h1"
        error={coffeeResult.error}
        onRetry={coffeeResult.refetch}
        retrying={coffeeResult.loading}
        title="Could not load coffee"
      />
    );
  }

  return (
    <CoffeeDetailLayout
      coffee={coffeeResult.data}
      backHref="/coffees"
      backLabel="Back to Discover"
      eyebrow="Verified catalog"
      attributes={normalizedAttributes}
      attributesLoading={attributesResult.loading}
      attributesError={attributesResult.error}
      onRetryAttributes={attributesResult.refetch}
      logsData={logsResult.data}
      logsLoading={logsResult.loading}
      logsError={logsResult.error}
      onRetryLogs={logsResult.refetch}
    />
  );
}
