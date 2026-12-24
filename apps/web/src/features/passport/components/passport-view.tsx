'use client';

import React from 'react';
import { ErrorState, LoadingState } from '@/components';
import { passportApi } from '@/lib/api';
import { useApiQuery } from '@/lib/hooks/use-api-query';
import { MilestoneBadgesSection } from './milestone-badges-section';
import { PassportCardsSection } from './passport-cards-section';
import { PassportHeader } from './passport-header';
import { RoasterStampsSection } from './roaster-stamps-section';

export function PassportView() {
  const { data, loading, error, refetch } = useApiQuery(
    ['passport', 'summary'],
    (signal) => passportApi.get({ signal }),
  );

  if (loading && !data) {
    return <LoadingState variant="cards" count={6} label="Opening your Coffee Passport" />;
  }

  if (error || !data) {
    return (
      <ErrorState
        as="h1"
        error={error}
        onRetry={refetch}
        retrying={loading}
        title="Could not open your Coffee Passport"
      />
    );
  }

  return (
    <div className="space-y-12 overflow-x-clip">
      <PassportHeader passport={data} />
      <PassportCardsSection cards={data.cards} />
      <RoasterStampsSection roasterStamps={data.roasterStamps} />
      <MilestoneBadgesSection badges={data.badges} />
    </div>
  );
}
