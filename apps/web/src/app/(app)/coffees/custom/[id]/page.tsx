import type { Metadata } from 'next';
import { CustomCoffeeDetailView } from '@/features/coffees/components/custom-coffee-detail-view';

export const metadata: Metadata = {
  title: 'Private Coffee | BrewQuest',
  description: 'View and manage a private custom coffee on your personal BrewQuest shelf.',
};

export default function CustomCoffeeDetailsPage({ params }: { params: { id: string } }) {
  return <CustomCoffeeDetailView coffeeId={params.id} />;
}
