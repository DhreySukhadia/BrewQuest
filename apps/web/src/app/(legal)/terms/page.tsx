import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalDocument, type LegalSection } from '@/features/legal/components/legal-document';

export const metadata: Metadata = {
  title: 'Terms of Service | BrewQuest',
  description: 'The simple ground rules for keeping your coffee journal with BrewQuest.',
};

const sections: LegalSection[] = [
  {
    title: 'Your account',
    body: (
      <p>
        Use an email address that belongs to you, and keep your password to yourself. What happens
        in your journal happens under your name.
      </p>
    ),
  },
  {
    title: 'Your journal',
    body: (
      <p>
        The brews, tasting notes and private coffees you add stay private to your account. The{' '}
        <Link
          href="/privacy"
          className="text-foreground decoration-caramel font-medium underline underline-offset-4"
        >
          Privacy Policy
        </Link>{' '}
        explains what is kept and how it is used.
      </p>
    ),
  },
  {
    title: 'The coffee library',
    body: (
      <p>
        The coffees in Discover are reviewed before they appear. Roasters change their beans and
        blends, so treat the details as a guide and the bag in your hand as the final word.
      </p>
    ),
  },
  {
    title: 'Taste guidance',
    body: (
      <p>
        Coffee DNA and recommendations are suggestions drawn from what you log and the preferences
        you share. They grow more personal as you brew, and your own palate always has the last say.
      </p>
    ),
  },
  {
    title: 'Fair use',
    body: (
      <p>
        Please don&rsquo;t try to reach another person&rsquo;s account, disrupt the service or
        misuse it. Accounts that do may be suspended.
      </p>
    ),
  },
];

export default function TermsOfServicePage() {
  return (
    <LegalDocument
      title="Terms of"
      accent="Service"
      subtitle="The simple ground rules for keeping your coffee journal with BrewQuest."
      sections={sections}
      related={{ label: 'Read the Privacy Policy', href: '/privacy' }}
    />
  );
}
