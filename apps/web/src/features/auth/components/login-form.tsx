'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { authErrorMessage, guardAuthCall } from '../lib/auth-errors';
import { validateEmail } from '../lib/validation';
import {
  AuthAlert,
  AuthCheckbox,
  AuthField,
  AuthSubmitButton,
  PasswordField,
  SocialSignIn,
} from './auth-form-controls';

interface LoginErrors {
  email?: string | null;
  password?: string | null;
}

function validate(email: string, password: string): LoginErrors {
  return {
    email: validateEmail(email),
    password: password ? null : 'Enter your password.',
  };
}

export function LoginForm({
  callbackPath,
  notice,
}: {
  /** Already checked by `safeCallbackPath`. */
  callbackPath: string;
  notice?: 'password-reset' | null;
}) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setSubmitted(true);
    setFormError(null);

    const nextErrors = validate(email, password);
    setErrors(nextErrors);
    if (nextErrors.email) return emailRef.current?.focus();
    if (nextErrors.password) return passwordRef.current?.focus();

    setPending(true);
    const { error } = await guardAuthCall(() =>
      authClient.signIn.email({
        email: email.trim(),
        password,
        // Unchecked: a browser-session cookie that ends when the browser closes.
        rememberMe: remember,
      }),
    );

    if (error) {
      setFormError(authErrorMessage(error));
      setPending(false);
      passwordRef.current?.select();
      return;
    }

    // Keep the button busy through navigation so it can't be pressed twice.
    router.replace(callbackPath);
    router.refresh();
  };

  // After the first attempt, errors update as people correct the fields.
  const revalidate = (nextEmail: string, nextPassword: string) => {
    if (submitted) setErrors(validate(nextEmail, nextPassword));
  };

  return (
    <div className="space-y-6">
      <form noValidate onSubmit={onSubmit} className="space-y-5" aria-busy={pending}>
        {notice === 'password-reset' ? (
          <AuthAlert tone="success">
            Your password has been updated. Log in with your new password.
          </AuthAlert>
        ) : null}
        {formError ? <AuthAlert tone="error">{formError}</AuthAlert> : null}

        <AuthField
          ref={emailRef}
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          required
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            revalidate(event.target.value, password);
          }}
          error={errors.email}
        />

        <PasswordField
          ref={passwordRef}
          label="Password"
          name="password"
          autoComplete="current-password"
          placeholder="Your password"
          required
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            revalidate(email, event.target.value);
          }}
          error={errors.password}
          labelAside={
            <Link
              href="/forgot-password"
              className="text-body-sm text-accent hover:text-coffee-brown underline-offset-4 transition-colors hover:underline"
            >
              Forgot password?
            </Link>
          }
        />

        <AuthCheckbox id="login-remember" checked={remember} onChange={setRemember}>
          Keep me signed in on this device
        </AuthCheckbox>

        <AuthSubmitButton pending={pending} pendingLabel="Signing you in…">
          Continue Brewing
        </AuthSubmitButton>
      </form>

      <SocialSignIn callbackPath={callbackPath} />
    </div>
  );
}
