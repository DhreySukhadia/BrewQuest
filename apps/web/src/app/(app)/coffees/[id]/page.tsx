import type { Metadata } from 'next';
import { PublicCoffeeDetailView } from '@/features/coffees/components/public-coffee-detail-view';

export const metadata: Metadata = {
  title: 'Coffee Details | BrewQuest',
  description: 'Inspect coffee origins, tasting notes, specifications, and your personal brew history.',
};

export default function CoffeeDetailsPage({ params }: { params: { id: string } }) {
  return <PublicCoffeeDetailView coffeeId={params.id} />;
}
