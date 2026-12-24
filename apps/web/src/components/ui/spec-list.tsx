import React from 'react';
import { cn } from '@/lib/utils';

export interface SpecItem {
  label: string;
  value: React.ReactNode;
}

export interface SpecListProps {
  items: readonly SpecItem[];
  className?: string;
}

const isEmpty = (value: React.ReactNode) =>
  value === null ||
  value === undefined ||
  typeof value === 'boolean' ||
  (typeof value === 'string' && value.trim() === '') ||
  (Array.isArray(value) && value.length === 0);

/** Ruled label/value rows. Rows without a value are left out, and so is a list without rows. */
export function SpecList({ items, className }: SpecListProps) {
  const rows = items.filter(({ value }) => !isEmpty(value));
  if (rows.length === 0) return null;

  return (
    <dl className={cn('divide-border border-border divide-y border-y', className)}>
      {rows.map(({ label, value }) => (
        <div
          key={label}
          className="grid grid-cols-[minmax(5rem,auto)_minmax(0,1fr)] items-baseline gap-6 py-3"
        >
          <dt className="text-body-sm text-outline">{label}</dt>
          <dd className="font-display text-body-lg text-primary break-words text-right">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
