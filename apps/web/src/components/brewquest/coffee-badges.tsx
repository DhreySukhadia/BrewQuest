import React from 'react';
import type { CoffeeFormat } from '@/lib/api/types';
import { COFFEE_FORMAT_LABELS } from '@/lib/brewquest-labels';
import { Badge, type BadgeProps } from '../ui/badge';
import { LockIcon } from '../ui/icons';

export interface FormatBadgeProps extends Pick<BadgeProps, 'tone' | 'className'> {
  /** Shows nothing for null: a coffee that hasn't been classified yet. */
  format: CoffeeFormat | null;
}

export function FormatBadge({ format, ...props }: FormatBadgeProps) {
  return format ? <Badge {...props}>{COFFEE_FORMAT_LABELS[format].label}</Badge> : null;
}

export type PrivateBadgeProps = Pick<BadgeProps, 'tone' | 'className'>;

/** Marks a coffee the user added themselves (`source: 'USER_CUSTOM'`). */
export function PrivateBadge(props: PrivateBadgeProps) {
  return (
    <Badge variant="soft" {...props}>
      <LockIcon className="h-3 w-3" />
      Private
      <span className="sr-only">, only you can see this coffee</span>
    </Badge>
  );
}
