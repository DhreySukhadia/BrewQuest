'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Used for the initials, and as the picture's alternative text. */
  name: string;
  src?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const SIZES = {
  sm: 'h-8 w-8 text-body-sm',
  md: 'h-10 w-10 text-body-md',
  lg: 'h-14 w-14 text-title-lg',
  xl: 'h-20 w-20 text-headline-sm',
};

function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).slice(0, 2);
  return words.map((word) => Array.from(word)[0] ?? '').join('') || '?';
}

/** A person's picture, or their initials when there is none or it fails to load. */
export function Avatar({ src, name, size = 'md', className, ...props }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  return (
    <div
      className={cn(
        'border-border bg-secondary text-accent font-display flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full border font-normal uppercase',
        SIZES[size],
        className,
      )}
      {...props}
    >
      {src && src !== failedSrc ? (
        // Profile pictures come from any host (e.g. Google), which next/image would need listed.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          // On a server-rendered page the picture can fail before React is there to hear `onError`.
          ref={(image) => {
            if (image?.complete && image.naturalWidth === 0) setFailedSrc(src);
          }}
          src={src}
          alt={name}
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover"
        />
      ) : (
        <>
          <span className="sr-only">{name}</span>
          <span aria-hidden>{initialsOf(name)}</span>
        </>
      )}
    </div>
  );
}
