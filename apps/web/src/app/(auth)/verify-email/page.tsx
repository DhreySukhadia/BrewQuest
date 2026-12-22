import type { Metadata } from 'next';
import { VerifyEmailPanel } from '@/features/auth/components/verify-email-panel';

export const metadata: Metadata = {
  title: 'Verify your email | BrewQuest',
};

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * Sign-up step two. Better Auth's verification link redirects here; on a bad or expired link it
 * appends `?error=INVALID_TOKEN` / `TOKEN_EXPIRED` / `USER_NOT_FOUND` / `INVALID_USER`.
 */
export default function VerifyEmailPage({ searchParams }: { searchParams: SearchParams }) {
  const error = searchParams.error;
  const linkError = (Array.isArray(error) ? error[0] : error) ?? null;

  return (
    <div className="mx-auto w-full max-w-2xl px-5 pb-20 pt-12 sm:pt-16">
      <VerifyEmailPanel linkError={linkError} />
    </div>
  );
}
