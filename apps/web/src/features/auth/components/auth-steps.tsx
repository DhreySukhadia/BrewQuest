import React from 'react';
import { cn } from '@/lib/utils';

const STEPS = ['Account', 'Verify', 'Palette profiling', 'First brew'] as const;

/**
 * Sign-up progress as a quiet line of type over a hairline that fills by step, rather than a
 * row of circles (1-based `current`).
 */
export function AuthSteps({ current }: { current: 1 | 2 | 3 | 4 }) {
  return (
    <nav aria-label="Sign-up progress" className="w-full">
      <ol className="text-body-sm flex flex-wrap gap-x-5 gap-y-1">
        {STEPS.map((label, index) => {
          const step = index + 1;
          const isCurrent = step === current;
          return (
            <li
              key={label}
              aria-current={isCurrent ? 'step' : undefined}
              className={cn(isCurrent ? 'text-foreground font-medium' : 'text-outline')}
            >
              <span className={cn('mr-1.5', isCurrent ? 'text-caramel' : 'text-outline/70')}>
                {String(step).padStart(2, '0')}
              </span>
              {label}
              {isCurrent ? <span className="sr-only"> (current step)</span> : null}
            </li>
          );
        })}
      </ol>
      <div aria-hidden className="bg-border/60 relative mt-3 h-px">
        <span
          className="bg-coffee-brown absolute inset-y-[-0.5px] left-0 h-[2px]"
          style={{ width: `${(current / STEPS.length) * 100}%` }}
        />
      </div>
    </nav>
  );
}
