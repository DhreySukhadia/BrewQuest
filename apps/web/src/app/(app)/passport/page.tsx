import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Coffee Passport | BrewQuest',
};

export default function PassportPage() {
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-bold text-[#2B1D14]">Coffee Passport</h1>
      <p className="text-[#5A3924]">
        Collected coffees, roaster stamps, and milestone badges earned from your brew journal.
      </p>
    </div>
  );
}
