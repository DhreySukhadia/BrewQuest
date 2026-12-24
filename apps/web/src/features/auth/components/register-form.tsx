'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { authErrorMessage, FEATURE_DISABLED_CODES, guardAuthCall } from '../lib/auth-errors';
import { DEFAULT_SIGNED_IN_PATH, NEW_ACCOUNT_PATH } from '../lib/redirects';
import {
  PASSWORD_MIN_LENGTH,
  splitFullName,
  validateEmail,
  validateFullName,
  validatePassword,
  validatePasswordConfirmation,
} from '../lib/validation';
import { saveVerificationSend } from '../lib/verification-status';
import {
  AuthAlert,
  AuthCheckbox,
  AuthField,
  AuthSubmitButton,
  PasswordField,
  PasswordStrengthMeter,
  SocialSignIn,
} from './auth-form-controls';

interface Values {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
}

type Errors = Partial<Record<keyof Values, string | null>>;

const FIELD_ORDER: Array<keyof Values> = [
  'fullName',
  'email',
  'password',
  'confirmPassword',
  'acceptedTerms',
];

function validate(values: Values): Errors {
  return {
    fullName: validateFullName(values.fullName),
    email: validateEmail(values.email),
    password: validatePassword(values.password),
    confirmPassword: validatePasswordConfirmation(values.password, values.confirmPassword),
    acceptedTerms: values.acceptedTerms
      ? null
      : 'Please accept the Terms of Craft and Privacy Charter to continue.',
  };
}

export function RegisterForm() {
  const router = useRouter();
  const [values, setValues] = useState<Values>({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptedTerms: false,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<{ message: string; accountExists: boolean } | null>(
    null,
  );
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const fieldRefs = useRef<Partial<Record<keyof Values, HTMLInputElement | null>>>({});

  const update = <K extends keyof Values>(key: K, value: Values[K]) => {
    const next = { ...values, [key]: value };
    setValues(next);
    if (submitted) setErrors(validate(next));
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setSubmitted(true);
    setFormError(null);

    const nextErrors = validate(values);
    setErrors(nextErrors);
    const firstInvalid = FIELD_ORDER.find((key) => nextErrors[key]);
    if (firstInvalid) {
      fieldRefs.current[firstInvalid]?.focus();
      return;
    }

    setPending(true);
    const email = values.email.trim();
    const { firstName, lastName } = splitFullName(values.fullName);
    const { error } = await guardAuthCall(() =>
      authClient.signUp.email({
        name: values.fullName.trim().replace(/\s+/g, ' '),
        firstName,
        ...(lastName ? { lastName } : {}),
        email,
        password: values.password,
      }),
    );

    if (error) {
      const accountExists = Boolean(error.code?.startsWith('USER_ALREADY_EXISTS'));
      setFormError({ message: authErrorMessage(error), accountExists });
      setPending(false);
      if (accountExists) fieldRefs.current.email?.focus();
      return;
    }

    // Better Auth signs the new account in. It sends a verification email on sign-up only when
    // `emailVerification.sendOnSignUp` is configured, which it isn't, so ask once here and record
    // what the server actually said for the verify page.
    const sent = await guardAuthCall(() =>
      authClient.sendVerificationEmail({ email, callbackURL: '/verify-email' }),
    );
    saveVerificationSend({
      email,
      at: Date.now(),
      status: !sent.error
        ? 'sent'
        : sent.error.code && FEATURE_DISABLED_CODES.has(sent.error.code)
          ? 'unavailable'
          : 'failed',
    });

    router.push('/verify-email');
    router.refresh();
  };

  return (
    <div className="space-y-7">
      <form noValidate onSubmit={onSubmit} className="space-y-6" aria-busy={pending}>
        {formError ? (
          <AuthAlert tone="error">
            {formError.message}
            {formError.accountExists ? (
              <>
                {' '}
                <Link href="/login" className="font-bold underline underline-offset-4">
                  Log in
                </Link>
              </>
            ) : null}
          </AuthAlert>
        ) : null}

        <AuthField
          ref={(el) => {
            fieldRefs.current.fullName = el;
          }}
          label="Full name"
          hint="As shown on your journal"
          name="name"
          autoComplete="name"
          placeholder="Your name"
          required
          value={values.fullName}
          onChange={(event) => update('fullName', event.target.value)}
          error={errors.fullName}
        />

        <AuthField
          ref={(el) => {
            fieldRefs.current.email = el;
          }}
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          required
          value={values.email}
          onChange={(event) => update('email', event.target.value)}
          error={errors.email}
        />

        <PasswordField
          ref={(el) => {
            fieldRefs.current.password = el;
          }}
          label="Password"
          hint={`${PASSWORD_MIN_LENGTH}+ characters`}
          name="new-password"
          autoComplete="new-password"
          placeholder={`At least ${PASSWORD_MIN_LENGTH} characters`}
          required
          minLength={PASSWORD_MIN_LENGTH}
          value={values.password}
          onChange={(event) => update('password', event.target.value)}
          error={errors.password}
        >
          <PasswordStrengthMeter password={values.password} />
        </PasswordField>

        <PasswordField
          ref={(el) => {
            fieldRefs.current.confirmPassword = el;
          }}
          label="Confirm password"
          name="confirm-password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          required
          value={values.confirmPassword}
          onChange={(event) => update('confirmPassword', event.target.value)}
          error={errors.confirmPassword}
        />

        <AuthCheckbox
          id="register-terms"
          checked={values.acceptedTerms}
          onChange={(checked) => update('acceptedTerms', checked)}
          error={errors.acceptedTerms}
        >
          I agree to the{' '}
          <Link
            href="/terms"
            className="text-foreground decoration-caramel font-semibold underline underline-offset-4"
          >
            Terms of Craft
          </Link>{' '}
          and accept that my tasting notes are stored as described in the{' '}
          <Link
            href="/privacy"
            className="text-foreground decoration-caramel font-semibold underline underline-offset-4"
          >
            Privacy Charter
          </Link>
          .
        </AuthCheckbox>

        <AuthSubmitButton pending={pending} pendingLabel="Creating your BrewQuest…">
          Create My BrewQuest
        </AuthSubmitButton>
      </form>

      <SocialSignIn callbackPath={DEFAULT_SIGNED_IN_PATH} newAccountPath={NEW_ACCOUNT_PATH} />

      <p className="text-body-md text-muted-foreground border-t pt-6">
        Already exploring?{' '}
        <Link
          href="/login"
          className="text-foreground decoration-caramel font-medium underline underline-offset-4"
        >
          Log in to your bench
        </Link>
      </p>
    </div>
  );
}
