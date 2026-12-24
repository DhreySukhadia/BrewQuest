'use client';

import React from 'react';
import { PageHeader } from '@/components';
import { SealIcon } from '@/components/ui/icons';
import type { PassportRoasterStamp } from '@/lib/api/types';
import { cn } from '@/lib/utils';

export interface RoasterStampsSectionProps {
  roasterStamps: readonly PassportRoasterStamp[];
}

export function RoasterStampsSection({ roasterStamps }: RoasterStampsSectionProps) {
  return (
    <section aria-labelledby="roaster-stamps-heading" className="space-y-6">
      <PageHeader
        id="roaster-stamps-heading"
        as="h2"
        size="section"
        title="Roaster stamps"
        subtitle="Try every verified release from a roaster to complete their Passport stamp."
      />

      {roasterStamps.length === 0 ? (
        <p className="text-body-md text-muted-foreground border-border border-y py-4">
          Roaster stamps appear here as soon as you log a coffee from any listed roaster.
        </p>
      ) : (
        <div className="overflow-hidden p-1">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {roasterStamps.map((stamp, index) => {
              const complete = stamp.total > 0 && stamp.collected >= stamp.total;
              const tiltClass = index % 2 === 0 ? '-rotate-[1.5deg]' : 'rotate-[1.5deg]';

              return (
                <div
                  key={stamp.roaster.id}
                  aria-label={`${stamp.roaster.name} · ${stamp.collected} of ${stamp.total}${complete ? ', complete' : ''}`}
                  className={cn(
                    'flex min-h-[124px] flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed px-3 py-4 text-center transition-transform duration-200',
                    tiltClass,
                    complete
                      ? 'border-accent bg-popover shadow-raised'
                      : 'border-outline/50 bg-card/80',
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    {complete ? (
                      <SealIcon className="text-accent h-4 w-4 shrink-0" />
                    ) : null}
                    <span
                      className={cn(
                        'text-label-sm uppercase',
                        complete ? 'text-accent' : 'text-muted-foreground',
                      )}
                    >
                      {complete ? 'Completed' : 'In progress'}
                    </span>
                  </div>

                  <p className="font-display text-body-lg text-primary break-words font-normal leading-snug">
                    {stamp.roaster.name}
                  </p>

                  <p className="text-body-sm text-muted-foreground">
                    {stamp.collected} of {stamp.total}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
