import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Small companion glyph from the Stitch design (hero "Beanii Companion" note).
 * This is an interface icon, not the Beanii mascot artwork.
 */
export function BeaniiGlyph({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'bg-primary text-accent-container inline-flex shrink-0 items-center justify-center rounded-full',
        className ?? 'h-10 w-10',
      )}
    >
      <svg className="h-1/2 w-1/2" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 3C7.58 3 4 6.58 4 11C4 16.52 8.5 21 12 21C15.5 21 20 16.52 20 11C20 6.58 16.42 3 12 3ZM12 18.5C9.8 18.5 6.5 15.1 6.5 11C6.5 8 9 5.5 12 5.5C12.5 5.5 13.5 6.2 13 8C12.4 10.1 11.2 11.8 11.2 14C11.2 15.5 11.8 17 12 18.5Z" />
      </svg>
    </span>
  );
}

export function ArrowRight({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      className={cn('h-4 w-4', className)}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M5 12h14M13 6l6 6-6 6"
      />
    </svg>
  );
}
