'use client';

import React from 'react';
import Link from 'next/link';
import { Badge, buttonVariants, PageHeader } from '@/components';
import { attributesApi, coffeeDnaApi, passportApi } from '@/lib/api';
import { authClient } from '@/lib/auth-client';
import { COFFEE_DNA_STAGE_LABELS, EXPERIENCE_TIER_LABELS } from '@/lib/brewquest-labels';
import { useApiQuery } from '@/lib/hooks/use-api-query';
import { ProfileDnaSection } from './profile-dna-section';
import { ProfilePassportSnapshot } from './profile-passport-snapshot';

export function ProfileView() {
  const { data: session } = authClient.useSession();

  const dnaResult = useApiQuery(
    ['coffee-dna', 'profile'],
    (signal) => coffeeDnaApi.get({ signal }),
  );

  const attributesResult = useApiQuery(
    ['attributes', 'list'],
    (signal) => attributesApi.list(undefined, { signal }),
  );

  const passportResult = useApiQuery(
    ['passport', 'profile-snapshot'],
    (signal) => passportApi.get({ signal }),
  );

  const sessionUser = session?.user as
    | { name?: string | null; username?: string | null; email?: string | null }
    | undefined;

  const displayName = sessionUser?.name?.trim() || 'Your coffee profile';
  const username = sessionUser?.username?.trim() || null;
  const dna = dnaResult.data;

  const personaCopy = dna ? EXPERIENCE_TIER_LABELS[dna.persona] : null;
  const stageCopy = dna ? COFFEE_DNA_STAGE_LABELS[dna.stage] : null;

  return (
    <div className="space-y-12">
      <header className="border-border border-b pb-7">
        <PageHeader
          id="profile-page-title"
          as="h1"
          size="page"
          eyebrow={stageCopy ? `Coffee DNA · ${stageCopy.label}` : 'Coffee DNA & Identity'}
          title={displayName}
          subtitle={
            <span className="inline-flex flex-wrap items-center gap-2.5">
              {username ? <span className="text-foreground font-medium">@{username}</span> : null}
              {personaCopy ? <Badge variant="soft">{personaCopy.label}</Badge> : null}
              {stageCopy ? <span>{stageCopy.description}</span> : null}
            </span>
          }
          actions={
            <>
              <Link href="/settings" className={buttonVariants({ variant: 'primary', size: 'md' })}>
                Edit settings
              </Link>
              <Link
                href="/onboarding"
                className={buttonVariants({ variant: 'outline', size: 'md' })}
              >
                Update onboarding
              </Link>
            </>
          }
        />
      </header>

      <ProfileDnaSection
        dna={dna}
        dnaLoading={dnaResult.loading}
        dnaError={dnaResult.error}
        onRetryDna={dnaResult.refetch}
        attributes={attributesResult.data ?? []}
      />

      <ProfilePassportSnapshot
        passport={passportResult.data}
        loading={passportResult.loading}
        error={passportResult.error}
        onRetry={passportResult.refetch}
      />
    </div>
  );
}
