import React, { useId } from 'react';
import type { RecommendationReason } from '@/lib/api/types';
import { cn } from '@/lib/utils';

export interface ReasonListProps {
  /** Best reason first, as the API returns them. */
  reasons: readonly RecommendationReason[];
  title?: string;
  max?: number;
  tone?: 'light' | 'dark';
  className?: string;
}

/** Why a coffee was recommended, in words. Never show `matchScore`: 50 means neutral, not 50%. */
export function ReasonList({
  reasons,
  title = 'Why this?',
  max,
  tone = 'light',
  className,
}: ReasonListProps) {
  const titleId = useId();
  const dark = tone === 'dark';
  if (reasons.length === 0) return null;

  return (
    <div className={className}>
      <p
        id={titleId}
        className={cn('text-label-sm uppercase', dark ? 'text-accent-container' : 'text-accent')}
      >
        {title}
      </p>
      <ul aria-labelledby={titleId} className="mt-3 space-y-2">
        {reasons.slice(0, max).map(({ code, text }) => (
          <li
            key={`${code}-${text}`}
            className={cn(
              'text-body-md flex items-baseline gap-3',
              dark ? 'text-primary-foreground/85' : 'text-muted-foreground',
            )}
          >
            <span aria-hidden className="bg-caramel h-px w-4 shrink-0 -translate-y-1" />
            <span className="min-w-0 break-words">{text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
