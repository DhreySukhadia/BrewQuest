'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { authErrorMessage, guardAuthCall } from '../lib/auth-errors';
import {
  PASSWORD_MIN_LENGTH,
  validatePassword,
  validatePasswordConfirmation,
} from '../lib/validation';
import {
  AuthAlert,
  AuthSubmitButton,
  PasswordField,
  PasswordStrengthMeter,
} from './auth-form-controls';
import { buttonVariants } from '@/components/ui/button-variants';
import { ArrowRightIcon, ShieldIcon } from './auth-icons';

const INVALID_TOKEN_CODES = new Set(['INVALID_TOKEN', 'TOKEN_EXPIRED']);

/** Shown when the link is missing, expired, invalid or already used. */
export function ResetLinkProblem({ missing = false }: { missing?: boolean }) {
  return (
    <div className="space-y-6">
      <AuthAlert tone={missing ? 'info' : 'error'}>
        <p className="text-foreground font-medium">
          {missing ? 'This page needs a reset link.' : 'This reset link no longer works.'}
        </p>
        <p className="text-muted-foreground mt-1">
          {missing
            ? 'Open the link from your password reset email, or request a new one.'
            : 'Reset links expire after 60 minutes and can only be used once. Request a new one to continue.'}
        </p>
      </AuthAlert>
      <Link
        href="/forgot-password"
        className={buttonVariants({
          size: 'lg',
          className: 'text-title-md group h-[3.25rem] w-full rounded-sm font-medium',
        })}
      >
        Request a new link
        <ArrowRightIcon className="transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none" />
      </Link>
    </div>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<{ password?: string | null; confirmation?: string | null }>(
    {},
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [tokenRejected, setTokenRejected] = useState(false);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [secureTransport, setSecureTransport] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmationRef = useRef<HTMLInputElement>(null);

  useEffect(() => setSecureTransport(window.location.protocol === 'https:'), []);

  const validate = (nextPassword: string, nextConfirmation: string) => ({
    password: validatePassword(nextPassword),
    confirmation: validatePasswordConfirmation(nextPassword, nextConfirmation),
  });

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending || done) return;
    setSubmitted(true);
    setFormError(null);

    const nextErrors = validate(password, confirmation);
    setErrors(nextErrors);
    if (nextErrors.password) return passwordRef.current?.focus();
    if (nextErrors.confirmation) return confirmationRef.current?.focus();

    setPending(true);
    const { error } = await guardAuthCall(() =>
      authClient.resetPassword({ newPassword: password, token }),
    );
    if (error) {
      setPending(false);
      if (error.code && INVALID_TOKEN_CODES.has(error.code)) {
        setTokenRejected(true);
        return;
      }
      setFormError(authErrorMessage(error));
      return;
    }

    // Resetting doesn't sign anyone in, so continue to login with a confirmation.
    setDone(true);
    router.replace('/login?notice=password-reset');
  };

  if (tokenRejected) return <ResetLinkProblem />;

  return (
    <div className="space-y-6">
      <form noValidate onSubmit={onSubmit} className="space-y-6" aria-busy={pending}>
        {formError ? <AuthAlert tone="error">{formError}</AuthAlert> : null}
        {done ? <AuthAlert tone="success">Password updated. Taking you to login…</AuthAlert> : null}

        <PasswordField
          ref={passwordRef}
          label="New password"
          name="new-password"
          autoComplete="new-password"
          placeholder={`Minimum ${PASSWORD_MIN_LENGTH} characters`}
          required
          minLength={PASSWORD_MIN_LENGTH}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            if (submitted) setErrors(validate(event.target.value, confirmation));
          }}
          error={errors.password}
        >
          <PasswordStrengthMeter
            password={password}
            note="Mixing upper and lower case, numbers and symbols makes it stronger."
          />
        </PasswordField>

        <PasswordField
          ref={confirmationRef}
          label="Confirm new password"
          name="confirm-password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          required
          value={confirmation}
          onChange={(event) => {
            setConfirmation(event.target.value);
            if (submitted) setErrors(validate(password, event.target.value));
          }}
          error={errors.confirmation}
        />

        <AuthSubmitButton pending={pending || done} pendingLabel="Updating password…">
          Update Password &amp; Continue
        </AuthSubmitButton>
      </form>

      <p className="text-body-sm text-outline flex items-center gap-2">
        <ShieldIcon className="text-caramel h-4 w-4 shrink-0" />
        <span>
          Single-use link ending in &bull;&bull;&bull;{token.slice(-4)}
          {secureTransport ? ' · secure connection' : null}
        </span>
      </p>
    </div>
  );
}
