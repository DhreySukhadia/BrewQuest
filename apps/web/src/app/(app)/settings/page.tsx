import type { Metadata } from 'next';
import { SettingsView } from '@/features/settings/components/settings-view';

export const metadata: Metadata = {
  title: 'Settings | BrewQuest',
  description: 'Manage your BrewQuest account details, taste preferences, and password.',
};

export default function SettingsPage() {
  return <SettingsView />;
}
