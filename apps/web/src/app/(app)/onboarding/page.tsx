import type { Metadata } from 'next';
import { OnboardingWizard } from '@/features/onboarding/components/onboarding-wizard';

export const metadata: Metadata = {
  title: 'Taste Onboarding | BrewQuest',
  description:
    'Share how you drink coffee today and pick your favourite notes to shape your initial Coffee DNA.',
};

export default function OnboardingPage() {
  return <OnboardingWizard />;
}
