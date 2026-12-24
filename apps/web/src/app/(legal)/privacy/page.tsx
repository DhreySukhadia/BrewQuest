import type { Metadata } from 'next';
import { LegalDocument, type LegalSection } from '@/features/legal/components/legal-document';

export const metadata: Metadata = {
  title: 'Privacy Policy | BrewQuest',
  description: 'What BrewQuest keeps about you and your coffee, and what it is used for.',
};

/** Describes what the app stores today. Keep it in step with the database schema. */
const sections: LegalSection[] = [
  {
    title: 'What we keep',
    body: (
      <>
        <p>
          Your account: your name, username and email address, and your password as a one-way hash,
          never in plain text. If you sign in with Google, we also receive the name, email address
          and picture on your Google account.
        </p>
        <p>
          Your coffee: the brews you log, with their ratings and tasting notes, any private coffees
          you add, and the taste preferences you choose.
        </p>
        <p>
          Your sign-ins: when each session began, with the IP address and browser it came from.
        </p>
      </>
    ),
  },
  {
    title: 'How it is used',
    body: (
      <p>
        Your brews and preferences shape your Coffee DNA, your recommendations and your Coffee
        Passport. Your account details and sign-in records keep you signed in and keep other people
        out.
      </p>
    ),
  },
  {
    title: 'Who can see it',
    body: (
      <p>
        Your journal, tasting notes and private coffees are visible only when signed in to your
        account. They are never shown to other people using BrewQuest.
      </p>
    ),
  },
  {
    title: 'Cookies and storage',
    body: (
      <p>
        BrewQuest uses cookies to sign you in and keep you signed in. Your browser also remembers a
        few small things until you close the tab, such as whether you have seen the opening
        animation. There are no advertising or analytics trackers.
      </p>
    ),
  },
  {
    title: 'What you can change',
    body: (
      <p>
        You can update your name, username, password and taste preferences in your settings, and edit
        or delete your brews whenever you like.
      </p>
    ),
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalDocument
      title="Privacy"
      accent="Policy"
      subtitle="What BrewQuest keeps about you and your coffee, and what it is used for."
      sections={sections}
      related={{ label: 'Read the Terms of Service', href: '/terms' }}
    />
  );
}
