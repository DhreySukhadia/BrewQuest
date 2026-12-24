import type { Metadata } from 'next';
import { ProfileView } from '@/features/profile/components/profile-view';

export const metadata: Metadata = {
  title: 'Profile & Coffee DNA | BrewQuest',
  description: 'Explore your eight-dimension Coffee DNA profile, brewing habits, and Passport summary.',
};

export default function ProfilePage() {
  return <ProfileView />;
}
