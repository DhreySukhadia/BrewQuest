import React from 'react';
import { cn } from '@/lib/utils';

export interface LoadingSpinnerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

const SIZES = {
  sm: 'h-4 w-4 border-2',
  md: 'h-8 w-8 border-[3px]',
  lg: 'h-12 w-12 border-4',
};

export function LoadingSpinner({ size = 'md', label, className, ...props }: LoadingSpinnerProps) {
  return (
    <div
      role="status"
      className={cn('flex flex-col items-center justify-center gap-3 p-4', className)}
      {...props}
    >
      <div
        aria-hidden
        className={cn('border-border border-t-accent animate-spin rounded-full', SIZES[size])}
      />
      {label ? (
        <p className="text-body-sm text-outline">{label}</p>
      ) : (
        <span className="sr-only">Loading…</span>
      )}
    </div>
  );
}
