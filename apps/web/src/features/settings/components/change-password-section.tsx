'use client';

import React, { useState } from 'react';
import { Button, TextField, useToast } from '@/components';
import { authClient } from '@/lib/auth-client';

const MIN_PASSWORD_LENGTH = 8;

export function ChangePasswordSection() {
  const { toast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    if (!currentPassword) {
      setErrorMessage('Please enter your current password.');
      return;
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setErrorMessage(`New password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('New password and confirmation do not match.');
      return;
    }

    setSaving(true);
    setErrorMessage(null);

    try {
      const result = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      });

      if (result.error) {
        const rawMessage = result.error.message || '';
        const oauthHint =
          /credential|no password|account not found/i.test(rawMessage)
            ? ' If you signed in with Google without setting a password, password change is not available here.'
            : '';
        setErrorMessage(
          (rawMessage || 'Could not change your password.') + oauthHint,
        );
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      toast({
        variant: 'success',
        title: 'Password updated',
        description: 'Use your new password the next time you sign in.',
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not change your password. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      aria-labelledby="settings-password-heading"
      className="border-border space-y-6 border-t pt-8"
    >
      <div className="space-y-1">
        <h2
          id="settings-password-heading"
          className="font-display text-headline-sm text-primary font-normal"
        >
          Change password
        </h2>
        <p className="text-body-sm text-muted-foreground">
          Update the password for your email sign-in.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <TextField
          label="Current password"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          disabled={saving}
          required
        />

        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          disabled={saving}
          hint="At least 8 characters"
          required
        />

        <TextField
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          disabled={saving}
          required
        />

        {errorMessage ? (
          <p
            role="alert"
            className="text-body-sm text-destructive border-destructive border-l-2 pl-3"
          >
            {errorMessage}
          </p>
        ) : null}

        <div className="flex items-center justify-end">
          <Button type="submit" variant="primary" size="md" isLoading={saving}>
            Update password
          </Button>
        </div>
      </form>
    </section>
  );
}
