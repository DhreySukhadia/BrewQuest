'use client';

import React, { useId, useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { cn } from '@/lib/utils';
import { authErrorMessage, guardAuthCall } from '../lib/auth-errors';
import {
  estimatePasswordStrength,
  PASSWORD_STRENGTH_LABELS,
  type PasswordStrength,
} from '../lib/validation';
import { buttonVariants } from '@/components/ui/button-variants';
import { ArrowRightIcon, EyeIcon, EyeOffIcon, GoogleIcon } from './auth-icons';
import styles from './auth-motion.module.css';

/* ------------------------------------------------------------------------------------------ */
/* Text fields                                                                                */
/* ------------------------------------------------------------------------------------------ */

export interface AuthFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id'> {
  id?: string;
  label: string;
  /** Quiet note opposite the label, e.g. "8+ characters". */
  hint?: React.ReactNode;
  error?: string | null;
  /** Interactive control inside the field, on the right (e.g. the show-password button). */
  action?: React.ReactNode;
  /** Extra label-row content placed after the hint (e.g. a "Forgot password?" link). */
  labelAside?: React.ReactNode;
  /** Content under the field (e.g. the strength meter), before the error. */
  children?: React.ReactNode;
}

/**
 * A quiet field: soft warm fill, small corners and no outline. A line draws along the bottom
 * edge on focus (coffee brown, or red when the value needs attention).
 */
export const AuthField = React.forwardRef<HTMLInputElement, AuthFieldProps>(function AuthField(
  {
    id,
    label,
    hint,
    error,
    action,
    labelAside,
    children,
    className,
    'aria-describedby': describedBy,
    ...inputProps
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const describedByIds =
    [hint ? hintId : null, describedBy, error ? errorId : null].filter(Boolean).join(' ') ||
    undefined;

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={inputId} className="text-body-md text-foreground font-medium">
          {label}
        </label>
        {hint ? (
          <span id={hintId} className="text-body-sm text-outline">
            {hint}
          </span>
        ) : null}
        {labelAside}
      </div>

      <div
        className={cn(
          'relative rounded-sm',
          // The focus line: drawn from the left edge, along the bottom of the field.
          'after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:origin-left after:scale-x-0 after:transition-transform after:duration-300 after:ease-out focus-within:after:scale-x-100 motion-reduce:after:transition-none',
          error ? 'after:bg-destructive after:scale-x-100' : 'after:bg-coffee-brown',
        )}
      >
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedByIds}
          className={cn(
            'text-body-md text-foreground placeholder:text-outline bg-secondary/80 border-border/70 hover:border-outline/60 focus:bg-popover h-[3.25rem] w-full rounded-sm border-b px-4 outline-none transition-colors duration-200',
            action && 'pr-12',
            className,
          )}
          {...inputProps}
        />
        {action ? (
          <span className="absolute inset-y-0 right-1.5 flex items-center">{action}</span>
        ) : null}
      </div>

      {children}

      {error ? (
        <p id={errorId} className={cn('text-body-sm text-destructive', styles.reveal)}>
          {error}
        </p>
      ) : null}
    </div>
  );
});

export type PasswordFieldProps = Omit<AuthFieldProps, 'type' | 'action'>;

/** A password field with an accessible show/hide toggle; the two eye icons cross-fade. */
export const PasswordField = React.forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField({ id, ...props }, ref) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const [visible, setVisible] = useState(false);
    const iconClass =
      'absolute h-[1.125rem] w-[1.125rem] transition-[opacity,transform] duration-200 motion-reduce:transition-none';

    return (
      <AuthField
        ref={ref}
        id={inputId}
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        action={
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            aria-controls={inputId}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring relative inline-flex h-10 w-10 items-center justify-center rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-2"
          >
            <EyeIcon
              className={cn(iconClass, visible ? 'scale-75 opacity-0' : 'scale-100 opacity-100')}
            />
            <EyeOffIcon
              className={cn(iconClass, visible ? 'scale-100 opacity-100' : 'scale-75 opacity-0')}
            />
          </button>
        }
        {...props}
      />
    );
  },
);

/* ------------------------------------------------------------------------------------------ */
/* Password strength                                                                          */
/* ------------------------------------------------------------------------------------------ */

const STRENGTH_COLOURS: Record<PasswordStrength, string> = {
  0: 'bg-border',
  1: 'bg-[#B4572E]',
  2: 'bg-caramel',
  3: 'bg-coffee-brown',
  4: 'bg-primary-container',
};

/** A hairline that fills as the password gets stronger, with the strength in words. */
export function PasswordStrengthMeter({
  password,
  note,
}: {
  password: string;
  /** Optional guidance under the meter, e.g. "Mix cases and symbols". */
  note?: React.ReactNode;
}) {
  const score = estimatePasswordStrength(password);
  const label = password ? PASSWORD_STRENGTH_LABELS[score] : 'Not set yet';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-4">
        <div aria-hidden className="bg-border/60 relative h-px flex-1">
          <div
            className={cn(
              'absolute inset-y-[-0.5px] left-0 h-[2px] transition-[width,background-color] duration-500 ease-out motion-reduce:transition-none',
              STRENGTH_COLOURS[score],
            )}
            style={{ width: `${password ? Math.max(score, 0.5) * 25 : 0}%` }}
          />
        </div>
        <p aria-live="polite" className="text-body-sm text-outline shrink-0">
          <span className="sr-only">Password strength: </span>
          <span className={cn(password && 'text-muted-foreground font-medium')}>{label}</span>
        </p>
      </div>
      {note ? <p className="text-body-sm text-outline">{note}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Buttons, messages, checkbox                                                                */
/* ------------------------------------------------------------------------------------------ */

function Spinner() {
  return (
    <span
      aria-hidden
      className="h-4 w-4 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin"
    />
  );
}

/** The site's primary call-to-action button (same treatment as the landing page CTAs). */
export function AuthSubmitButton({
  pending,
  pendingLabel,
  children,
  className,
}: {
  pending: boolean;
  pendingLabel: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className={buttonVariants({
        size: 'lg',
        className: cn(
          'text-title-md group h-[3.25rem] w-full rounded-sm font-medium disabled:opacity-80',
          className,
        ),
      })}
    >
      {pending ? <Spinner /> : null}
      {pending ? pendingLabel : children}
      {pending ? null : (
        <ArrowRightIcon className="transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none" />
      )}
    </button>
  );
}

type AlertTone = 'error' | 'success' | 'info';

const ALERT_STYLES: Record<AlertTone, string> = {
  error: 'border-destructive text-destructive',
  success: 'border-[#4F6B43] text-foreground',
  info: 'border-caramel text-muted-foreground',
};

/**
 * Form-level message: text beside a thin coloured rule (the landing's "In plain words" aside),
 * not a box. Errors are announced immediately; other tones politely.
 */
export function AuthAlert({
  tone,
  children,
  className,
}: {
  tone: AlertTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'text-body-md border-l-2 py-0.5 pl-4',
        ALERT_STYLES[tone],
        styles.reveal,
        className,
      )}
    >
      {children}
    </div>
  );
}

export function AuthCheckbox({
  id,
  checked,
  onChange,
  error,
  children,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string | null;
  children: React.ReactNode;
}) {
  const errorId = `${id}-error`;
  return (
    <div className="space-y-1.5">
      <div className="flex items-start gap-3">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="focus-visible:ring-ring mt-[0.1875rem] h-[1.125rem] w-[1.125rem] shrink-0 cursor-pointer rounded-sm accent-[#2B1D14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        />
        <label htmlFor={id} className="text-body-sm text-muted-foreground cursor-pointer">
          {children}
        </label>
      </div>
      {error ? (
        <p
          id={errorId}
          className={cn('text-body-sm text-destructive pl-[1.875rem]', styles.reveal)}
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Social sign-in                                                                             */
/* ------------------------------------------------------------------------------------------ */

/**
 * Google sign-in exists on the server only when GOOGLE_CLIENT_ID/SECRET are set there, and the
 * browser can't ask, so the button is shown only when NEXT_PUBLIC_AUTH_GOOGLE_ENABLED="true".
 * Apple sign-in isn't configured on the server, so it isn't offered.
 */
export const isGoogleSignInEnabled = process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === 'true';

export function SocialSignIn({
  callbackPath,
  newAccountPath,
}: {
  callbackPath: string;
  /** Where to go instead when Google sign-in creates the account. */
  newAccountPath?: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isGoogleSignInEnabled) return null;

  const signInWithGoogle = async () => {
    setPending(true);
    setError(null);
    // On success the browser is redirected to Google, so pending stays on until it leaves.
    const { error: authError } = await guardAuthCall(() =>
      authClient.signIn.social({
        provider: 'google',
        callbackURL: callbackPath,
        ...(newAccountPath ? { newUserCallbackURL: newAccountPath } : {}),
      }),
    );
    if (authError) {
      setError(authErrorMessage(authError));
      setPending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4" role="presentation">
        <span className="bg-border/60 h-px flex-1" />
        <span className="text-body-sm text-outline">or</span>
        <span className="bg-border/60 h-px flex-1" />
      </div>
      <button
        type="button"
        onClick={signInWithGoogle}
        disabled={pending}
        className={buttonVariants({
          variant: 'outline',
          size: 'lg',
          className:
            'text-title-md h-[3.25rem] w-full gap-3 rounded-sm font-medium disabled:opacity-80',
        })}
      >
        {pending ? <Spinner /> : <GoogleIcon />}
        {pending ? 'Opening Google…' : 'Continue with Google'}
      </button>
      {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}
    </div>
  );
}
