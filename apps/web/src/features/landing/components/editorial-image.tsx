import React from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import type { LandingImage } from '../content';

export interface EditorialImageProps {
  image: LandingImage;
  /** Sizing/aspect classes for the frame, e.g. "aspect-[4/5]". The frame reserves space (no CLS). */
  className?: string;
  sizes?: string;
  priority?: boolean;
  /** Slot children are layered above the image (overlays, markers). */
  children?: React.ReactNode;
}

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
const percent = (value: number) => `${(value * 100).toFixed(1)}%`;

/**
 * Crop styles for an image's focal point. Without zoom the focal point steers `object-position`.
 * With zoom, the transform origin is chosen so the focal point lands as close to the centre of
 * the frame as possible while the scaled image still covers the frame (origin clamped to 0–1).
 */
function cropStyle(image: LandingImage): React.CSSProperties | undefined {
  if (!image.focus) return undefined;
  const { x, y } = image.focus;
  if (!image.zoom || image.zoom <= 1) return { objectPosition: `${percent(x)} ${percent(y)}` };
  const s = image.zoom;
  const origin = (f: number) => clamp((s * f - 0.5) / (s - 1));
  return {
    transform: `scale(${s})`,
    transformOrigin: `${percent(origin(x))} ${percent(origin(y))}`,
  };
}

/**
 * Photograph frame. Renders the image when `image.src` exists; otherwise a clearly labelled
 * placeholder describing the required photograph, so missing assets are never disguised.
 */
export function EditorialImage({
  image,
  className,
  sizes = '(min-width: 1024px) 50vw, 100vw',
  priority,
  children,
}: EditorialImageProps) {
  return (
    <div className={cn('bg-muted relative overflow-hidden', className)}>
      {image.src ? (
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
          style={cropStyle(image)}
        />
      ) : (
        <div
          role="img"
          aria-label={`Photograph placeholder: ${image.alt}`}
          className="absolute inset-0 flex flex-col justify-start bg-[repeating-linear-gradient(135deg,transparent_0_14px,hsl(var(--border)/0.35)_14px_15px)] p-6"
        >
          <span className="text-label-sm text-outline uppercase">Photograph to be supplied</span>
          <span className="font-display text-body-md text-muted-foreground mt-2 max-w-xs italic">
            {image.brief}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}
