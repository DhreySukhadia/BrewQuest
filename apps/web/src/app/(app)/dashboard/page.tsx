import type { Metadata } from 'next';
import { DashboardView } from '@/features/dashboard/components/dashboard-view';

export const metadata: Metadata = {
  title: 'Dashboard | BrewQuest',
  description: 'Coffees picked for you, your taste right now, recent brews and your Passport.',
};

export default function DashboardPage() {
  return <DashboardView />;
}
