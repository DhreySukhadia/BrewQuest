'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Button, LoadingState, TextField, useToast } from '@/components';
import { authClient } from '@/lib/auth-client';

interface SessionAccountUser {
  name?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  username?: string | null;
  email?: string | null;
}

export function AccountDetailsSection() {
  const { data: session, isPending, refetch } = authClient.useSession();
  const { toast } = useToast();

  const initializedRef = useRef(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const sessionUser = session?.user as SessionAccountUser | undefined;

  useEffect(() => {
    if (initializedRef.current || !sessionUser) return;
    const fallbackParts = (sessionUser.name ?? '').trim().split(/\s+/).filter(Boolean);
    setFirstName(sessionUser.firstName ?? fallbackParts[0] ?? '');
    setLastName(sessionUser.lastName ?? fallbackParts.slice(1).join(' '));
    setUsername(sessionUser.username ?? '');
    initializedRef.current = true;
  }, [sessionUser]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const trimmedFirstName = firstName.trim();
    const trimmedLastName = lastName.trim();
    const trimmedUsername = username.trim();

    if (!trimmedFirstName) {
      setErrorMessage('Please enter your first name.');
      return;
    }
    if (!trimmedUsername) {
      setErrorMessage('Please enter a username.');
      return;
    }

    setSaving(true);
    setErrorMessage(null);

    try {
      const result = await authClient.updateUser({
        firstName: trimmedFirstName,
        lastName: trimmedLastName,
        username: trimmedUsername,
      });

      if (result.error) {
        setErrorMessage(
          result.error.message || 'Could not update your account details. Please try again.',
        );
        return;
      }

      if (typeof refetch === 'function') {
        await refetch();
      }
      toast({
        variant: 'success',
        title: 'Account details updated',
        description: 'Your display name and username have been saved.',
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not update your account details. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="settings-account-heading" className="space-y-6">
      <div className="space-y-1">
        <h2
          id="settings-account-heading"
          className="font-display text-headline-sm text-primary font-normal"
        >
          Account details
        </h2>
        <p className="text-body-sm text-muted-foreground">
          Manage the name and handle shown across your profile.
        </p>
      </div>

      {isPending && !sessionUser ? (
        <LoadingState variant="rows" count={2} label="Loading account details" />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="border-border bg-card/60 rounded-sm border px-4 py-3">
            <p className="text-label-sm text-muted-foreground uppercase">Email address</p>
            <p className="text-body-md text-foreground mt-1 break-all">
              {sessionUser?.email ?? '—'}
            </p>
            <p className="text-body-sm text-muted-foreground mt-1">
              Email addresses are fixed to your account and cannot be changed here yet.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              label="First name"
              type="text"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              required
              disabled={saving}
              placeholder="First name"
            />

            <TextField
              label="Last name"
              hint="Optional"
              type="text"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              disabled={saving}
              placeholder="Last name"
            />
          </div>

          <TextField
            label="Username"
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
            disabled={saving}
            placeholder="your-handle"
            description="Shown as @username on your profile. Letters, numbers, and underscores only."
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
              Save account details
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
