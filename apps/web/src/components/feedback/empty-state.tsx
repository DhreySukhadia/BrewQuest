import React from 'react';
import Image from 'next/image';
import { StateMessage, type StateMessageProps } from './state-message';

export type EmptyStateProps = Omit<StateMessageProps, 'role'>;

/** Nothing here yet: say so calmly, and offer the next step in `action`. */
export function EmptyState({ icon, ...props }: EmptyStateProps) {
  return (
    <StateMessage
      icon={
        icon ?? (
          <Image
            src="/brand/brewquest-mark.png"
            alt=""
            width={208}
            height={352}
            sizes="48px"
            className="h-16 w-auto opacity-80"
          />
        )
      }
      {...props}
    />
  );
}
