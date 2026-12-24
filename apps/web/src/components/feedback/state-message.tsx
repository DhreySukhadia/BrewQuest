import React from 'react';
import { cn } from '@/lib/utils';

export interface StateMessageProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Decoration above the title. */
  icon?: React.ReactNode;
  /** Buttons or links. */
  action?: React.ReactNode;
  as?: 'h1' | 'h2' | 'h3';
  role?: 'alert';
  className?: string;
}

/** Shared layout of `EmptyState` and `ErrorState`: centred words between two hairlines. */
export function StateMessage({
  title,
  description,
  icon,
  action,
  as: Heading = 'h2',
  role,
  className,
}: StateMessageProps) {
  return (
    <div
      role={role}
      className={cn(
        'border-border flex flex-col items-center border-y px-5 py-14 text-center sm:py-16',
        className,
      )}
    >
      {icon ? <div className="mb-5">{icon}</div> : null}
      <Heading className="font-display text-headline-sm text-primary max-w-md font-normal">
        {title}
      </Heading>
      {description ? (
        <p className="text-body-md text-muted-foreground mt-2 max-w-md">{description}</p>
      ) : null}
      {action ? (
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">{action}</div>
      ) : null}
    </div>
  );
}
