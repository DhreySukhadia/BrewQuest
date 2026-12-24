'use client';

import React from 'react';
import Link from 'next/link';
import {
  buttonVariants,
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
  SpecList,
} from '@/components';
import type { PassportResponse } from '@/lib/api/types';

export interface ProfilePassportSnapshotProps {
  passport?: PassportResponse;
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
}

export function ProfilePassportSnapshot({
  passport,
  loading,
  error,
  onRetry,
}: ProfilePassportSnapshotProps) {
  const earnedBadges = passport?.badges.filter((badge) => badge.earned).length ?? 0;

  return (
    <section aria-labelledby="profile-passport-heading" className="space-y-4">
      <PageHeader
        id="profile-passport-heading"
        as="h2"
        size="section"
        title="Passport snapshot"
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/passport" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
              Open Passport
            </Link>
            <Link href="/brew-log" className={buttonVariants({ variant: 'primary', size: 'sm' })}>
              Go to Brew Log
            </Link>
          </div>
        }
      />

      {loading && !passport ? (
        <LoadingState variant="rows" count={2} label="Loading Passport summary" />
      ) : error || !passport ? (
        <ErrorState
          as="h3"
          error={error}
          onRetry={onRetry}
          retrying={loading}
          title="Could not load Passport snapshot"
        />
      ) : (
        <Card variant="default" className="p-5 sm:p-6">
          <SpecList
            items={[
              {
                label: 'Coffees collected',
                value: `${passport.summary.collected} of ${passport.summary.total}`,
              },
              {
                label: 'Milestone badges',
                value: `${earnedBadges} of ${passport.badges.length}`,
              },
              {
                label: 'Roaster stamps',
                value: String(passport.roasterStamps.length),
              },
            ]}
          />
        </Card>
      )}
    </section>
  );
}
