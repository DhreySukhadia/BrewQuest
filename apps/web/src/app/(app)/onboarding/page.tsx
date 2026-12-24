import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Taste Onboarding | BrewQuest',
};

export default function OnboardingPage() {
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-bold text-[#2B1D14]">Taste Onboarding</h1>
      <p className="text-[#5A3924]">
        Share your coffee experience level and flavour preferences to shape your initial Coffee DNA.
      </p>
    </div>
  );
}
