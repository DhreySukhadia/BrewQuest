'use client';

import { useCallback } from 'react';
import { useToast } from '@/components';
import type { BrewLogWriteResult } from '@/lib/api/types';
import { PASSPORT_BADGE_LABELS } from '@/lib/brewquest-labels';

/** Says a log was saved, then celebrates what it unlocked in the Passport. */
export function useBrewLogToasts() {
  const { toast } = useToast();

  return useCallback(
    (savedTitle: string, { brewLog, unlocked: { card, badges } }: BrewLogWriteResult) => {
      toast({ variant: 'success', title: savedTitle, description: brewLog.coffee.name });
      if (card) {
        toast({
          variant: 'unlock',
          eyebrow: 'New Passport card',
          title: card.coffee.name,
          description: 'This coffee is now in your Passport.',
        });
      }
      // A first cup can earn several badges at once. Together they fit on a phone.
      if (badges.length > 2) {
        toast({
          variant: 'unlock',
          eyebrow: 'Badges earned',
          title: `${badges.length} new badges`,
          description: badges.map(({ code }) => PASSPORT_BADGE_LABELS[code].label).join(', '),
        });
        return;
      }
      for (const { code } of badges) {
        const { label, description } = PASSPORT_BADGE_LABELS[code];
        toast({ variant: 'unlock', eyebrow: 'Badge earned', title: label, description });
      }
    },
    [toast],
  );
}
