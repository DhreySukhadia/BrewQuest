import type { Metadata } from 'next';
import { BrewLogDetailView } from '@/features/brew-log/components/brew-log-detail-view';

export const metadata: Metadata = {
  title: 'Brew Log Entry | BrewQuest',
  description: 'One cup from your brew journal: rating, notes and recipe.',
};

export default function BrewLogDetailPage({ params }: { params: { id: string } }) {
  // Keyed, so nothing from one entry is left behind on the next.
  return <BrewLogDetailView key={params.id} logId={params.id} />;
}
