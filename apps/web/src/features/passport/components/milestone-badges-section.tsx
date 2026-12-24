'use client';

import React from 'react';
import { PageHeader } from '@/components';
import { SealIcon } from '@/components/ui/icons';
import type { PassportBadgeProgress } from '@/lib/api/types';
import { PASSPORT_BADGE_LABELS } from '@/lib/brewquest-labels';
import { cn } from '@/lib/utils';
import { formatPassportDate, toProgressPercent } from '../lib/passport-helpers';

export interface MilestoneBadgesSectionProps {
  badges: readonly PassportBadgeProgress[];
}

export function MilestoneBadgesSection({ badges }: MilestoneBadgesSectionProps) {
  return (
    <section aria-labelledby="milestone-badges-heading" className="space-y-6">
      <PageHeader
        id="milestone-badges-heading"
        as="h2"
        size="section"
        title="Milestone badges"
        subtitle="Ten milestones spanning your first cup, brew methods, roasters, flavours, and instant favourites."
      />

      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-5">
        {badges.map((badge) => {
          const copy = PASSPORT_BADGE_LABELS[badge.code];
          const percent = toProgressPercent(badge.progress, badge.target);

          return (
            <div
              key={badge.code}
              className={cn(
                'flex flex-col justify-between gap-4 rounded-lg border p-4 transition-colors',
                badge.earned
                  ? 'border-primary-container bg-primary-container text-primary-foreground'
                  : 'border-border bg-card/70 text-foreground',
              )}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <SealIcon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      badge.earned ? 'text-accent-container' : 'text-outline',
                    )}
                  />
                  <span
                    className={cn(
                      'text-label-sm uppercase',
                      badge.earned ? 'text-accent-container' : 'text-muted-foreground',
                    )}
                  >
                    {badge.earned ? 'Earned' : `${badge.progress}/${badge.target}`}
                  </span>
                </div>

                <h3
                  className={cn(
                    'font-display text-body-lg font-normal leading-snug',
                    badge.earned ? 'text-primary-foreground' : 'text-primary',
                  )}
                >
                  {copy.label}
                </h3>

                <p
                  className={cn(
                    'text-body-sm leading-relaxed',
                    badge.earned ? 'text-primary-foreground/80' : 'text-muted-foreground',
                  )}
                >
                  {copy.description}
                </p>
              </div>

              {badge.earned ? (
                <p className="text-label-sm text-primary-foreground/75 border-primary-foreground/20 border-t pt-2.5">
                  {badge.awardedAt ? formatPassportDate(badge.awardedAt) : 'Unlocked'}
                </p>
              ) : (
                <div className="space-y-1.5">
                  <div
                    role="progressbar"
                    aria-valuenow={badge.progress}
                    aria-valuemin={0}
                    aria-valuemax={Math.max(badge.target, 1)}
                    aria-label={`${copy.label} progress`}
                    className="bg-secondary h-1.5 w-full overflow-hidden rounded-full"
                  >
                    <div
                      className="bg-accent h-full rounded-full transition-all duration-300"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
