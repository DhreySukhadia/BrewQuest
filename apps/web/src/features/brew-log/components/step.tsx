import React from 'react';
import { Card } from '@/components';

export interface StepProps {
  number: number;
  title: string;
  /** Opposite the title, e.g. a button. */
  aside?: React.ReactNode;
  children: React.ReactNode;
}

/** One numbered part of the brew form. */
export function Step({ number, title, aside, children }: StepProps) {
  return (
    <Card className="p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 className="font-display text-headline-sm text-primary flex items-center gap-3 font-normal">
          <span
            aria-hidden
            className="bg-primary-container text-primary-foreground text-body-sm flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-sans font-medium"
          >
            {number}
          </span>
          {title}
        </h3>
        {aside}
      </div>
      <div className="mt-6">{children}</div>
    </Card>
  );
}
