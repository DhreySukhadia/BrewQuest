import React from 'react';
import { cn } from '@/lib/utils';

const bar = 'bg-muted rounded-sm';

/** Same shape as `CoffeeCard`, so nothing jumps when the coffee arrives. */
export function CoffeeCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'border-border bg-card rounded-lg border p-6 motion-safe:animate-pulse',
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <div className={cn(bar, 'h-14 w-14')} />
        <div className={cn(bar, 'h-6 w-20')} />
      </div>
      <div className={cn(bar, 'mt-6 h-4 w-24')} />
      <div className={cn(bar, 'mt-2 h-6 w-3/4')} />
      <div className={cn(bar, 'mt-2 h-4 w-1/2')} />
      <div className="mt-6 flex gap-2">
        <div className={cn(bar, 'h-6 w-20')} />
        <div className={cn(bar, 'h-6 w-16')} />
      </div>
    </div>
  );
}

/** Same shape as `CoffeeRow`. */
export function CoffeeRowSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'flex min-h-[4.25rem] items-center gap-4 px-3 py-3 motion-safe:animate-pulse',
        className,
      )}
    >
      <div className={cn(bar, 'h-11 w-11 shrink-0')} />
      <div className="flex-1 space-y-2">
        <div className={cn(bar, 'h-4 w-1/2')} />
        <div className={cn(bar, 'h-3 w-1/3')} />
      </div>
      <div className={cn(bar, 'h-6 w-16')} />
    </div>
  );
}
