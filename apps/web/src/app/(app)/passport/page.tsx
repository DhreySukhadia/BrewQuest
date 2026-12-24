import type { Metadata } from 'next';
import { PassportView } from '@/features/passport/components/passport-view';

export const metadata: Metadata = {
  title: 'Coffee Passport | BrewQuest',
  description:
    'Collected coffees, roaster stamps, and milestone badges earned from your BrewQuest brew journal.',
};

export default function PassportPage() {
  return <PassportView />;
}
