import type { Metadata } from 'next';
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import styles from '@/features/auth/components/auth-motion.module.css';
import { LoginForm } from '@/features/auth/components/login-form';
import { safeCallbackPath } from '@/features/auth/lib/redirects';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Log in | BrewQuest',
};

type SearchParams = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const delay = (ms: number) => ({ '--rise-delay': `${ms}ms` }) as React.CSSProperties;

/** Two faint lines of steam that draw themselves once behind the heading. Decorative only. */
function SteamLines({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 240 320"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      className={cn(styles.draw, className)}
    >
      <path
        pathLength={1}
        strokeWidth={1.5}
        d="M96 312c-34-38-30-74 2-108s36-70 6-104-30-66 4-92"
      />
      <path
        pathLength={1}
        strokeWidth={1.25}
        d="M150 300c-26-32-22-62 4-90s28-58 4-86-22-54 6-76"
      />
    </svg>
  );
}

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const callbackPath = safeCallbackPath(first(searchParams.callbackUrl));
  const notice = first(searchParams.notice) === 'password-reset' ? 'password-reset' : null;

  return (
    <div className="relative px-5 pb-24 pt-14 md:px-12 md:pt-20">
      <SteamLines className="text-caramel/25 pointer-events-none absolute left-1/2 top-4 hidden h-[24rem] -translate-x-[30rem] md:block" />

      <div className="relative mx-auto w-full max-w-md">
        <header className={cn(styles.rise, 'text-center')}>
          <p className="text-label-sm text-accent inline-flex items-center gap-2 uppercase">
            <span aria-hidden className="bg-accent h-1.5 w-1.5 rounded-full" />
            Your bench
          </p>
          <h1 className="font-display text-display-mobile md:text-display text-primary mt-4 font-normal">
            Welcome <em className="italic">back.</em>
          </h1>
          <div className="mt-5 flex items-center justify-center gap-3">
            <Image
              src="/beanii/beanii-wave.png"
              alt="Beanii, the BrewQuest companion"
              width={80}
              height={80}
              className="h-11 w-11 rounded-full object-cover"
            />
            <p className="font-display text-title-lg text-muted-foreground font-normal italic">
              Ready for your next cup?
            </p>
          </div>
        </header>

        <div className={cn(styles.rise, 'mt-12')} style={delay(140)}>
          <LoginForm callbackPath={callbackPath} notice={notice} />
        </div>

        <div className={cn(styles.rise, 'mt-12 border-t pt-8 text-center')} style={delay(240)}>
          <p className="text-body-md text-muted-foreground">
            New to BrewQuest?{' '}
            <Link
              href="/register"
              className="text-foreground decoration-caramel font-medium underline underline-offset-4"
            >
              Create an account
            </Link>
          </p>
          <p className="text-body-sm text-outline mt-3">
            Passwords are hashed, never stored in plain text.
          </p>
        </div>
      </div>
    </div>
  );
}
