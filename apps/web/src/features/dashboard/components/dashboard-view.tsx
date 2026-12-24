'use client';

import React from 'react';
import Link from 'next/link';
import { buttonVariants, PageHeader } from '@/components';
import { brewLogHref } from '@/features/brew-log/lib/brew-log-params';
import { brewLogsApi, coffeeDnaApi, passportApi, recommendationsApi } from '@/lib/api';
import { useSession } from '@/lib/auth-client';
import { useApiQuery } from '@/lib/hooks/use-api-query';
import { OnboardingNudge } from './onboarding-nudge';
import { PassportSnapshot } from './passport-snapshot';
import { PicksSection } from './picks-section';
import { RecentBrews } from './recent-brews';
import { TasteStrip } from './taste-strip';

const PICKS = 5;
const RECENT_BREWS = 4;

export function DashboardView() {
  const { data: session } = useSession();
  const firstName = session?.user.firstName?.trim();

  // Four separate requests: each section loads, fails and retries on its own.
  const dna = useApiQuery(['coffee-dna'], (signal) => coffeeDnaApi.get({ signal }));
  const picks = useApiQuery(['recommendations', PICKS], (signal) =>
    recommendationsApi.get(PICKS, { signal }),
  );
  const recent = useApiQuery(['brew-logs', 'recent', RECENT_BREWS], (signal) =>
    brewLogsApi.list({ limit: RECENT_BREWS }, { signal }),
  );
  const passport = useApiQuery(['passport'], (signal) => passportApi.get({ signal }));

  return (
    <div className="space-y-14 md:space-y-16">
      <div className="space-y-8">
        <PageHeader
          eyebrow="Your coffee table"
          title={firstName ? 'Good to see you,' : 'Good to see you.'}
          accent={firstName ? `${firstName}.` : undefined}
          subtitle="What are you drinking today?"
          actions={
            <Link
              href={brewLogHref({ composing: true })}
              className={buttonVariants({ size: 'lg' })}
            >
              Log a brew
            </Link>
          }
        />
        {dna.data?.onboardedAt === null ? <OnboardingNudge /> : null}
      </div>

      <PicksSection query={picks} logCount={dna.data?.logCount} />
      <TasteStrip query={dna} />

      <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 lg:col-span-7">
          <RecentBrews query={recent} />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <PassportSnapshot query={passport} />
        </div>
      </div>
    </div>
  );
}
