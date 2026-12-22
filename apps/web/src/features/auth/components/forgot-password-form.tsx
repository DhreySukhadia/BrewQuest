'use client';

import React, { useRef, useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { authErrorMessage, FEATURE_DISABLED_CODES, guardAuthCall } from '../lib/auth-errors';
import { validateEmail } from '../lib/validation';
import { AuthAlert, AuthField, AuthSubmitButton } from './auth-form-controls';

type Outcome =
  | { kind: 'requested'; email: string }
  | { kind: 'unavailable'; message: string }
  | { kind: 'error'; message: string };

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setSubmitted(true);
    setOutcome(null);

    const error = validateEmail(email);
    setFieldError(error);
    if (error) return emailRef.current?.focus();

    setPending(true);
    const address = email.trim();
    const { error: authError } = await guardAuthCall(() =>
      authClient.requestPasswordReset({
        email: address,
        // Better Auth checks the token, then redirects here with ?token=… or ?error=INVALID_TOKEN.
        redirectTo: `${window.location.origin}/reset-password`,
      }),
    );
    setPending(false);

    if (!authError) {
      // Better Auth answers the same way whether or not an account exists, and so do we.
      setOutcome({ kind: 'requested', email: address });
    } else if (authError.code && FEATURE_DISABLED_CODES.has(authError.code)) {
      setOutcome({ kind: 'unavailable', message: authErrorMessage(authError) });
    } else {
      setOutcome({ kind: 'error', message: authErrorMessage(authError) });
    }
  };

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-6" aria-busy={pending}>
      {outcome?.kind === 'requested' ? (
        <AuthAlert tone="success">
          If there&rsquo;s a BrewQuest account for <strong>{outcome.email}</strong>, a reset link is
          being sent to it. The link works for 60 minutes.
        </AuthAlert>
      ) : null}
      {outcome?.kind === 'unavailable' ? (
        <AuthAlert tone="info">{outcome.message}</AuthAlert>
      ) : null}
      {outcome?.kind === 'error' ? <AuthAlert tone="error">{outcome.message}</AuthAlert> : null}

      <AuthField
        ref={emailRef}
        label="Email address"
        hint="Required"
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com"
        required
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          if (submitted) setFieldError(validateEmail(event.target.value));
        }}
        error={fieldError}
      />

      <AuthSubmitButton pending={pending} pendingLabel="Sending…">
        {outcome?.kind === 'requested' ? 'Send another link' : 'Send Reset Link'}
      </AuthSubmitButton>
    </form>
  );
}
