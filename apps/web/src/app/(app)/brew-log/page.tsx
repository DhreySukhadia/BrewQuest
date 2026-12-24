import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { LoadingState } from '@/components';
import { BrewLogView } from '@/features/brew-log/components/brew-log-view';

export const metadata: Metadata = {
  title: 'Brew Log | BrewQuest',
  description: 'Log a coffee, look back through your journal and keep your private coffees.',
};

export default function BrewLogPage() {
  return (
    <Suspense fallback={<LoadingState variant="rows" label="Loading your brew log" />}>
      <BrewLogView />
    </Suspense>
  );
}
