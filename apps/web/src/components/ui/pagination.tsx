'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { buttonVariants } from './button-variants';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';

export interface PaginationProps {
  /** `page`, `limit` and `total` exactly as the API returns them. Pages start at 1. */
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
  /** Names the navigation for screen readers, e.g. "Brew log pages". */
  label?: string;
  className?: string;
}

/** Previous / next with a page indicator. Shows nothing when everything fits on one page. */
export function Pagination({
  page,
  limit,
  total,
  onPageChange,
  label = 'Pages',
  className,
}: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / limit));
  // Past the end (e.g. after deleting the last item of the last page), Previous must still work.
  if (pageCount === 1 && page <= 1) return null;

  const first = (page - 1) * limit + 1;
  const last = Math.min(page * limit, total);

  const step = (target: number, enabled: boolean, content: React.ReactNode) => (
    <button
      type="button"
      // Not `disabled`: that would drop keyboard focus on reaching the first or last page.
      aria-disabled={!enabled}
      onClick={() => enabled && onPageChange(target)}
      className={buttonVariants({
        variant: 'outline',
        className: cn(!enabled && 'hover:bg-background cursor-not-allowed opacity-50'),
      })}
    >
      {content}
    </button>
  );

  return (
    <nav
      aria-label={label}
      className={cn(
        'flex items-center justify-between gap-4 sm:justify-center sm:gap-8',
        className,
      )}
    >
      {step(
        Math.min(page - 1, pageCount),
        page > 1,
        <>
          <ChevronLeftIcon />
          <span className="sr-only sm:not-sr-only">Previous</span>
        </>,
      )}
      <p aria-live="polite" className="text-body-sm text-outline text-center">
        <span className="text-body-md text-foreground block font-medium">
          Page {page} of {pageCount}
        </span>
        {first <= last ? `${first}–${last} of ${total}` : `${total} in total`}
      </p>
      {step(
        page + 1,
        page < pageCount,
        <>
          <span className="sr-only sm:not-sr-only">Next</span>
          <ChevronRightIcon />
        </>,
      )}
    </nav>
  );
}
