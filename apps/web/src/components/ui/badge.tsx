import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** `outline` for facts about something, `soft` to lift one of them out. */
  variant?: 'outline' | 'soft';
  /** `dark` on espresso cards. */
  tone?: 'light' | 'dark';
}

/** Small uppercase editorial tag. Use `FormatBadge` and `PrivateBadge` for coffees. */
export function Badge({ variant = 'outline', tone = 'light', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'text-label-sm inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-2.5 py-1 uppercase',
        tone === 'dark'
          ? 'border-primary-foreground/30 text-primary-foreground/90'
          : 'border-border text-muted-foreground',
        variant === 'soft' && (tone === 'dark' ? 'bg-primary-foreground/10' : 'bg-muted'),
        className,
      )}
      {...props}
    />
  );
}
