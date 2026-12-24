import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export interface TextLinkProps {
  href: string;
  children: React.ReactNode;
  className?: string;
}

/** The quiet link that leads from a dashboard section to its full page. */
export function TextLink({ href, children, className }: TextLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        'text-body-md text-accent focus-visible:ring-ring inline-flex min-h-11 items-center rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2',
        className,
      )}
    >
      {children}
    </Link>
  );
}
