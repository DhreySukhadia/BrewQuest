import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { LoadingState } from '@/components';
import { CoffeeDiscoverView } from '@/features/coffees/components/coffee-discover-view';

export const metadata: Metadata = {
  title: 'Discover Coffees | BrewQuest',
  description: 'Search verified whole-bean, ground, and instant coffees across roasters and tasting notes.',
};

export default function CoffeesExplorerPage() {
  return (
    <Suspense fallback={<LoadingState variant="cards" count={6} label="Loading coffee shelf" />}>
      <CoffeeDiscoverView />
    </Suspense>
  );
}
