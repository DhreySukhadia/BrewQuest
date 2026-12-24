import React from 'react';
import { cn } from '@/lib/utils';
import { CoffeeCardSkeleton, CoffeeRowSkeleton } from './coffee-card-skeleton';

export interface LoadingStateProps {
  /** The shape of what is on its way: a grid of cards, a list of rows, or one item in full. */
  variant?: 'cards' | 'rows' | 'detail';
  /** Cards or rows to draw. */
  count?: number;
  /** Read out by screen readers. */
  label?: string;
  className?: string;
}

export function LoadingState({
  variant = 'cards',
  count = variant === 'cards' ? 6 : 4,
  label = 'Loading…',
  className,
}: LoadingStateProps) {
  const items = Array.from({ length: count }, (_, index) => index);
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      {variant === 'cards' ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((index) => (
            <CoffeeCardSkeleton key={index} />
          ))}
        </div>
      ) : variant === 'rows' ? (
        <div className="divide-border divide-y">
          {items.map((index) => (
            <CoffeeRowSkeleton key={index} />
          ))}
        </div>
      ) : (
        <div aria-hidden className="max-w-2xl motion-safe:animate-pulse">
          <div className="bg-muted h-4 w-28 rounded-sm" />
          <div className="bg-muted mt-5 h-10 w-3/4 rounded-sm" />
          <div className="bg-muted mt-4 h-4 w-full rounded-sm" />
          <div className="bg-muted mt-2 h-4 w-2/3 rounded-sm" />
          <div className="divide-border border-border mt-10 divide-y border-y">
            {items.map((index) => (
              <div key={index} className="flex justify-between py-4">
                <div className="bg-muted h-4 w-20 rounded-sm" />
                <div className={cn('bg-muted h-4 rounded-sm', index % 2 ? 'w-24' : 'w-36')} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
