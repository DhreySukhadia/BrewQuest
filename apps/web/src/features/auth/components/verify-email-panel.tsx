'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { cn } from '@/lib/utils';
import { authErrorMessage, FEATURE_DISABLED_CODES, guardAuthCall } from '../lib/auth-errors';
import { NEW_ACCOUNT_PATH } from '../lib/redirects';
import {
  readVerificationSend,
  saveVerificationSend,
  webmailInboxUrl,
  type VerificationSendRecord,
} from '../lib/verification-status';
import { buttonVariants } from '@/components/ui/button-variants';
import { AuthAlert } from './auth-form-controls';
import { ArrowLeftIcon, ArrowRightIcon, ClockIcon, ExternalIcon, MailIcon } from './auth-icons';
import styles from './auth-motion.module.css';

/** Minimum gap between verification emails from this page. */
const RESEND_COOLDOWN_MS = 30_000;

/** Better Auth's default `emailVerification.expiresIn` (seconds), as configured today. */
const LINK_LIFETIME_LABEL = '1 hour';

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
}

/** The envelope floats on the page; its two wisps of steam draw in once. Decorative only. */
function Envelope() {
  return (
    <svg aria-hidden viewBox="0 0 96 80" className="mx-auto h-28 w-32 sm:h-32 sm:w-36">
      <g className={styles.draw}>
        <path
          pathLength={1}
          d="M44 16c-3-4 2-7-1-11M52 16c-3-4 2-7-1-11"
          stroke="#B88646"
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
        />
      </g>
      <rect
        x="10"
        y="22"
        width="76"
        height="50"
        rx="3"
        fill="#F7F1EA"
        stroke="#D2C4BD"
        strokeWidth="1.25"
      />
      <path d="M18 28h60v14H18z" fill="#FFFFFF" />
      <path
        d="M10 26 48 52l38-26"
        fill="#EFE5D8"
        stroke="#D2C4BD"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <circle cx="48" cy="50" r="8" fill="#5A3924" />
      <path
        d="M48 44.5c-1.8 2-1.8 9 0 11"
        stroke="#B88646"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Sign-up step two of four (see `AuthSteps`), as the page's single overline. */
function StepMarker() {
  return (
    <p className="text-label-sm text-accent inline-flex items-center gap-2 uppercase">
      <span aria-hidden className="bg-accent h-1.5 w-1.5 rounded-full" />
      Step 2 of 4 · Verify
    </p>
  );
}

const primaryClass = buttonVariants({
  size: 'lg',
  className: 'text-title-md group h-[3.25rem] w-full rounded-sm font-medium',
});
const secondaryClass = buttonVariants({
  variant: 'outline',
  size: 'lg',
  className:
    'text-title-md h-[3.25rem] w-full rounded-sm font-medium disabled:cursor-not-allowed disabled:opacity-60',
});
const arrowClass =
  'transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none';
const delay = (ms: number) => ({ '--rise-delay': `${ms}ms` }) as React.CSSProperties;

/**
 * Step two of sign-up. Everything it says reflects what the server actually returned: it shows
 * "Check your inbox" only after a send the server accepted, and says plainly when verification
 * email isn't switched on.
 */
export function VerifyEmailPanel({ linkError }: { linkError: string | null }) {
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [record, setRecord] = useState<VerificationSendRecord | null>(null);
  const [recordLoaded, setRecordLoaded] = useState(false);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null,
  );
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    setRecord(readVerificationSend());
    setRecordLoaded(true);
  }, []);

  const email = session?.user.email ?? record?.email ?? null;
  // Only trust a stored outcome for the address now in view.
  const status = record && record.email === email ? record.status : null;
  const cooldownEndsAt = record && record.email === email ? record.at + RESEND_COOLDOWN_MS : 0;
  const now = useNow(cooldownEndsAt > Date.now());
  const cooldownLeft = Math.max(0, Math.ceil((cooldownEndsAt - now) / 1000));

  const send = async () => {
    if (!email || sending || cooldownLeft > 0) return;
    setSending(true);
    setFeedback(null);
    const { error } = await guardAuthCall(() =>
      authClient.sendVerificationEmail({
        email,
        callbackURL: '/verify-email',
      }),
    );
    const next: VerificationSendRecord = {
      email,
      at: Date.now(),
      status: !error
        ? 'sent'
        : error.code && FEATURE_DISABLED_CODES.has(error.code)
          ? 'unavailable'
          : 'failed',
    };
    saveVerificationSend(next);
    setRecord(next);
    setFeedback(
      error
        ? { tone: 'error', text: authErrorMessage(error) }
        : { tone: 'success', text: `A new verification link has been sent to ${email}.` },
    );
    setSending(false);
  };

  const returnToSignup = async () => {
    setLeaving(true);
    // A new account is signed in straight away, and signed-in visitors can't open /register.
    if (session) await guardAuthCall(() => authClient.signOut());
    router.push('/register');
    router.refresh();
  };

  if (sessionPending || !recordLoaded) {
    return (
      <div aria-busy="true" className="flex flex-col items-center gap-8 py-10 text-center">
        <StepMarker />
        <Envelope />
        <p className="text-body-md text-muted-foreground">Checking your account…</p>
      </div>
    );
  }

  const verified = session?.user.emailVerified === true;

  let title: string;
  let body: React.ReactNode;
  if (verified) {
    title = 'Your email is verified.';
    body = (
      <>
        <strong className="text-foreground font-medium">{email}</strong> is confirmed. Your coffee
        companion is awake.
      </>
    );
  } else if (!email) {
    title = 'Nothing to verify yet.';
    body = 'Create an account or log in, and we’ll help you confirm your email address.';
  } else if (linkError) {
    title = 'That link didn’t work.';
    body = (
      <>
        The verification link has expired or isn’t valid. Send a fresh one to{' '}
        <strong className="text-foreground font-medium">{email}</strong>.
      </>
    );
  } else if (status === 'sent') {
    title = 'Check your inbox.';
    body = (
      <>
        We sent a verification link to{' '}
        <strong className="text-foreground font-medium">{email}</strong>. Tap the link to awaken
        your coffee companion.
      </>
    );
  } else if (status === 'unavailable') {
    title = 'Your account is ready.';
    body = (
      <>
        We couldn’t send a verification email to{' '}
        <strong className="text-foreground font-medium">{email}</strong>: email verification isn’t
        switched on for BrewQuest yet. You’re signed in and can carry on.
      </>
    );
  } else {
    title = 'Verify your email.';
    body = (
      <>
        Send a verification link to <strong className="text-foreground font-medium">{email}</strong>{' '}
        to confirm it’s yours.
      </>
    );
  }

  const inboxUrl = status === 'sent' && email && !verified ? webmailInboxUrl(email) : null;
  const canSend = Boolean(email) && !verified;
  const sendLabel = sending
    ? 'Sending…'
    : cooldownLeft > 0
      ? `Resend in ${cooldownLeft}s`
      : status === 'sent' || linkError
        ? 'Resend email'
        : status === 'unavailable' || status === 'failed'
          ? 'Try sending again'
          : 'Send verification email';

  return (
    <div className="flex flex-col items-center text-center">
      <div className={styles.rise}>
        <StepMarker />
      </div>
      <div className={cn(styles.rise, 'mt-8')} style={delay(80)}>
        <Envelope />
      </div>

      <div className={styles.rise} style={delay(160)}>
        <h1 className="font-display text-display-mobile md:text-display text-primary mt-8 font-normal">
          {title}
        </h1>
        <p className="text-body-lg text-muted-foreground mx-auto mt-5 max-w-md">{body}</p>

        {status === 'sent' && !verified ? (
          <p className="text-body-sm text-outline mt-4 inline-flex items-center gap-2">
            <ClockIcon className="text-caramel h-3.5 w-3.5" />
            The link is valid for {LINK_LIFETIME_LABEL}.
          </p>
        ) : null}
      </div>

      <div className={cn(styles.rise, 'mt-10 w-full max-w-xs space-y-3')} style={delay(240)}>
        {verified || status === 'unavailable' ? (
          <Link href={NEW_ACCOUNT_PATH} className={primaryClass}>
            Set up your taste profile
            <ArrowRightIcon className={arrowClass} />
          </Link>
        ) : null}
        {inboxUrl ? (
          <a href={inboxUrl} target="_blank" rel="noopener noreferrer" className={primaryClass}>
            Open email app
            <ExternalIcon />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : null}
        {canSend ? (
          <button
            type="button"
            onClick={send}
            disabled={sending || cooldownLeft > 0}
            aria-disabled={sending || cooldownLeft > 0}
            className={cn(
              status === 'sent' || status === 'unavailable' ? secondaryClass : primaryClass,
              'gap-2.5 disabled:cursor-not-allowed disabled:opacity-60',
            )}
          >
            <MailIcon />
            {sendLabel}
          </button>
        ) : null}
        {!email ? (
          <>
            <Link href="/register" className={primaryClass}>
              Create an account
              <ArrowRightIcon className={arrowClass} />
            </Link>
            <Link href="/login" className={secondaryClass}>
              Log in
            </Link>
          </>
        ) : null}
      </div>

      {feedback ? (
        <AuthAlert tone={feedback.tone} className="mt-5 w-full max-w-md text-left">
          {feedback.text}
        </AuthAlert>
      ) : null}

      <figure
        className={cn(
          styles.rise,
          'border-caramel mt-14 w-full max-w-md border-l-2 pl-5 text-left',
        )}
        style={delay(320)}
      >
        <blockquote className="font-display text-headline-sm text-primary font-normal italic">
          &ldquo;Fresh roasts don&rsquo;t rush, and neither do we.&rdquo;
        </blockquote>
        <figcaption className="text-body-sm text-muted-foreground mt-2">
          {status === 'sent' && !verified
            ? 'Your coffee journey is almost ready. Take a breath, prepare your kettle, and check your spam folder if the email doesn’t arrive shortly.'
            : 'Your coffee journey is almost ready.'}
        </figcaption>
      </figure>

      {email && !verified ? (
        <button
          type="button"
          onClick={returnToSignup}
          disabled={leaving}
          className="text-body-sm text-muted-foreground hover:text-foreground mt-10 inline-flex items-center gap-2 underline-offset-4 transition-colors hover:underline disabled:opacity-60"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          Wrong email address? Return to signup
        </button>
      ) : null}
    </div>
  );
}
