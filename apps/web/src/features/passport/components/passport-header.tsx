'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { buttonVariants, Card, PageHeader } from '@/components';
import type { PassportResponse } from '@/lib/api/types';
import { toProgressPercent } from '../lib/passport-helpers';

export interface PassportHeaderProps {
  passport: PassportResponse;
}

export function PassportHeader({ passport }: PassportHeaderProps) {
  const { summary, badges, roasterStamps } = passport;
  const earnedBadges = badges.filter((badge) => badge.earned).length;
  const completedRoasters = roasterStamps.filter(
    (stamp) => stamp.total > 0 && stamp.collected >= stamp.total,
  ).length;
  const collectionPercent = toProgressPercent(summary.collected, summary.total);

  return (
    <section aria-labelledby="passport-page-title" className="space-y-6">
      <PageHeader
        id="passport-page-title"
        as="h1"
        size="page"
        eyebrow="Coffee Passport"
        title="Every verified cup"
        accent="you have explored"
        subtitle="Collected coffees, roaster stamps, and milestone badges recorded from your brew journal."
        actions={
          <Link href="/brew-log" className={buttonVariants({ variant: 'primary', size: 'md' })}>
            Log a brew
          </Link>
        }
      />

      <Card variant="default" className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-5 p-6 sm:p-7 lg:col-span-7">
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-headline-sm text-primary font-normal">
                  {summary.collected} of {summary.total} verified coffees collected
                </p>
                <span className="text-label-sm text-accent uppercase">{collectionPercent}%</span>
              </div>

              <div
                role="progressbar"
                aria-valuenow={summary.collected}
                aria-valuemin={0}
                aria-valuemax={Math.max(summary.total, 1)}
                aria-label="Verified coffees collected"
                className="bg-secondary h-2.5 w-full overflow-hidden rounded-full"
              >
                <div
                  className="bg-primary-container h-full rounded-full transition-all duration-300"
                  style={{ width: `${collectionPercent}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1">
                <div className="space-y-0.5">
                  <p className="text-label-sm text-muted-foreground uppercase">Milestone badges</p>
                  <p className="font-display text-body-lg text-primary font-normal">
                    {earnedBadges} of {badges.length} earned
                  </p>
                </div>

                <div className="space-y-0.5">
                  <p className="text-label-sm text-muted-foreground uppercase">Roaster stamps</p>
                  <p className="font-display text-body-lg text-primary font-normal">
                    {roasterStamps.length === 0
                      ? 'None unlocked yet'
                      : `${roasterStamps.length} started · ${completedRoasters} complete`}
                  </p>
                </div>
              </div>
            </div>

            <p className="text-body-sm text-muted-foreground border-border border-t pt-4">
              Verified catalog coffees unlock Passport cards and roaster stamps. Private custom
              coffees don&rsquo;t create cards, though they still count toward First Cup and Brew
              Method badges.
            </p>
          </div>

          <div className="border-border relative min-h-[200px] border-t lg:col-span-5 lg:min-h-full lg:border-t-0 lg:border-l">
            <Image
              src="/landing/passport-travel-journal.jpg"
              alt="BrewQuest coffee passport travel journal"
              fill
              sizes="(max-width: 1024px) 100vw, 440px"
              className="object-cover"
              priority
            />
            <div
              aria-hidden
              className="from-primary-container/85 via-primary-container/25 absolute inset-0 bg-gradient-to-t to-transparent"
            />
            <div className="relative z-10 flex h-full items-end p-5">
              <span className="bg-primary-container/90 text-primary-foreground text-label-sm rounded-sm px-3 py-1.5 uppercase">
                Field Journal · V1 Collection
              </span>
            </div>
          </div>
        </div>
      </Card>
    </section>
  );
}
