import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import styles from '@/features/auth/components/auth-motion.module.css';
import {
  ResetLinkProblem,
  ResetPasswordForm,
} from '@/features/auth/components/reset-password-form';
import { SectionIntro } from '@/features/landing/components/section-intro';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Reset password | BrewQuest',
};

type SearchParams = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const delay = (ms: number) => ({ '--rise-delay': `${ms}ms` }) as React.CSSProperties;

/**
 * Better Auth's reset link checks the token first, then redirects here with `?token=…` when it is
 * valid or `?error=INVALID_TOKEN` when it is expired, unknown or already used. The token is
 * checked again when the new password is submitted.
 */
export default function ResetPasswordPage({ searchParams }: { searchParams: SearchParams }) {
  const token = first(searchParams.token);
  const linkError = first(searchParams.error);

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 px-5 pb-24 pt-12 md:px-12 md:pt-16 lg:grid-cols-12 lg:gap-x-8">
      <div className="lg:col-span-5 lg:col-start-3">
        <div className={styles.rise}>
          <SectionIntro
            as="h1"
            overline="Account recovery"
            title={
              <>
                Choose a new <em className="italic">password.</em>
              </>
            }
            lede="Almost there. Pick a password to protect your coffee profile, brew notes and tasting journal."
          />
        </div>

        <div className={cn(styles.rise, 'mt-10 max-w-md')} style={delay(120)}>
          {linkError ? (
            <ResetLinkProblem />
          ) : token ? (
            <ResetPasswordForm token={token} />
          ) : (
            <ResetLinkProblem missing />
          )}
        </div>

        <p
          className={cn(
            styles.rise,
            'text-body-md text-muted-foreground mt-12 max-w-md border-t pt-6',
          )}
          style={delay(220)}
        >
          Remember your password?{' '}
          <Link
            href="/login"
            className="text-foreground decoration-caramel font-medium underline underline-offset-4"
          >
            Return to login
          </Link>
        </p>
      </div>
    </div>
  );
}
