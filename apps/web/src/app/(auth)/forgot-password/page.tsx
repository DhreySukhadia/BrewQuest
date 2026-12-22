import type { Metadata } from 'next';
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeftIcon } from '@/features/auth/components/auth-icons';
import styles from '@/features/auth/components/auth-motion.module.css';
import { ForgotPasswordForm } from '@/features/auth/components/forgot-password-form';
import { SectionIntro } from '@/features/landing/components/section-intro';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Forgot password | BrewQuest',
};

const delay = (ms: number) => ({ '--rise-delay': `${ms}ms` }) as React.CSSProperties;

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-y-14 px-5 pb-24 pt-12 md:px-12 md:pt-16 lg:grid-cols-12 lg:gap-x-8">
      <div className="lg:col-span-5 lg:col-start-3">
        <Link
          href="/login"
          className={cn(
            styles.rise,
            'text-body-sm text-muted-foreground hover:text-foreground group inline-flex items-center gap-2 transition-colors',
          )}
        >
          <ArrowLeftIcon className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5 motion-reduce:transition-none" />
          Back to login
        </Link>

        <div className={styles.rise} style={delay(80)}>
          <SectionIntro
            as="h1"
            overline="Account recovery"
            title={
              <>
                Let&rsquo;s get you back to <em className="italic">brewing.</em>
              </>
            }
            lede="Enter the email you signed up with and we’ll send you a secure link to choose a new password."
            className="mt-10"
          />
        </div>

        <div className={cn(styles.rise, 'mt-10 max-w-md')} style={delay(180)}>
          <ForgotPasswordForm />
          <p className="text-body-sm text-outline mt-6">
            Reset links last 60 minutes and work only once.
          </p>
        </div>
      </div>

      {/* Marginalia: Beanii's note, set apart by the landing's thin accent rule. */}
      <aside
        aria-label="A note from Beanii"
        className={cn(
          styles.rise,
          'border-accent max-w-sm border-l-2 pl-5 lg:col-span-3 lg:col-start-9 lg:mt-44 lg:self-start',
        )}
        style={delay(300)}
      >
        <Image
          src="/beanii/beanii-wave.png"
          alt=""
          width={80}
          height={80}
          className="h-12 w-12 rounded-full object-cover"
        />
        <p className="font-display text-body-lg text-primary mt-4 italic">
          Beanii will keep your brew notes and saved origins safe until you return.
        </p>
      </aside>
    </div>
  );
}
