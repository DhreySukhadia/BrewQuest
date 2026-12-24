import React from 'react';
import { cn } from '@/lib/utils';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * `default` is soft parchment. `featured` (crisp white, soft shadow) and `dark` (espresso) are
   * for one panel on a page at most.
   */
  variant?: 'default' | 'outline' | 'featured' | 'dark';
}

const VARIANTS = {
  default: 'border-border bg-card text-card-foreground',
  outline: 'border-border text-foreground bg-transparent',
  featured: 'border-border bg-popover text-popover-foreground shadow-raised',
  dark: 'bg-primary-container text-primary-foreground border-transparent',
};

export function Card({ className, variant = 'default', ...props }: CardProps) {
  return (
    <div
      className={cn('overflow-hidden rounded-lg border', VARIANTS[variant], className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-2 p-6', className)} {...props} />;
}

export function CardTitle({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn('font-display text-headline-sm font-normal', className)} {...props}>
      {children}
    </h3>
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-body-md opacity-85', className)} {...props} />;
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-6 pt-0', className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('border-border/60 mt-auto flex items-center gap-3 border-t p-6', className)}
      {...props}
    />
  );
}
