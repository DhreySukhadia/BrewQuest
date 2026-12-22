'use client';

import React, { useEffect, useRef, useState } from 'react';
import { onStartupComplete } from '@/components/feedback/startup-signal';

/**
 * idle   — server render / still under the startup overlay: entrance elements hidden.
 * play   — the directed entrance runs (once per full page load).
 * static — reduced motion, or the entrance already played this page load: final composition.
 */
type IntroState = 'idle' | 'play' | 'static';

/** Matches the startup overlay's own CSS failsafe: never leave the intro hidden past this. */
const START_FALLBACK_MS = 10_000;
/** Pointer-light smoothing per frame (0–1). */
const POINTER_EASE = 0.08;

/** Like the startup animation: survives client-side navigation, resets on a full page load. */
let introPlayed = false;

interface HeroControllerProps {
  className: string;
  labelledBy: string;
  children: React.ReactNode;
}

/**
 * Section element for the cinematic intro. Owns the lifecycle only — when the entrance starts,
 * scroll progress and the pointer light — and writes everything per-frame as CSS custom
 * properties / data attributes on its own element, so animation never re-renders React.
 */
export function HeroController({ className, labelledBy, children }: HeroControllerProps) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<IntroState>('idle');

  // Entrance: wait for the startup animation to finish uncovering the page.
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || introPlayed) {
      setState('static');
      return;
    }

    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      introPlayed = true;
      setState('play');
    };
    const unsubscribe = onStartupComplete(start);
    const fallback = window.setTimeout(start, START_FALLBACK_MS);
    return () => {
      unsubscribe();
      window.clearTimeout(fallback);
    };
  }, []);

  // Scroll progress, pointer light and off-screen pausing.
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let scrollFrame = 0;
    let lastProgress = -1;
    const updateScroll = () => {
      scrollFrame = 0;
      const rect = el.getBoundingClientRect();
      const progress = Math.min(Math.max(-rect.top / rect.height, 0), 1);
      if (Math.abs(progress - lastProgress) < 0.0005) return;
      lastProgress = progress;
      el.style.setProperty('--p', progress.toFixed(4));
    };
    const onScroll = () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
    };

    // Only listen to scroll while the hero is on screen; pause the loops when it is not.
    const observer = new IntersectionObserver(([entry]) => {
      el.dataset.visible = String(entry.isIntersecting);
      if (entry.isIntersecting) {
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
      } else {
        window.removeEventListener('scroll', onScroll);
      }
    });
    observer.observe(el);

    // Pointer light: mouse/trackpad only, eased toward the cursor, idle when settled.
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let pointerFrame = 0;
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    const stepPointer = () => {
      current.x += (target.x - current.x) * POINTER_EASE;
      current.y += (target.y - current.y) * POINTER_EASE;
      el.style.setProperty('--gx', current.x.toFixed(3));
      el.style.setProperty('--gy', current.y.toFixed(3));
      const settled =
        Math.abs(target.x - current.x) < 0.002 && Math.abs(target.y - current.y) < 0.002;
      pointerFrame = settled ? 0 : requestAnimationFrame(stepPointer);
    };
    const kickPointer = () => {
      if (!pointerFrame) pointerFrame = requestAnimationFrame(stepPointer);
    };
    const onPointerMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      target.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      target.y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      kickPointer();
    };
    const onPointerLeave = () => {
      target.x = 0;
      target.y = 0;
      kickPointer();
    };
    if (finePointer) {
      el.addEventListener('pointermove', onPointerMove);
      el.addEventListener('pointerleave', onPointerLeave);
    }

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(scrollFrame);
      cancelAnimationFrame(pointerFrame);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <section
      ref={ref}
      aria-labelledby={labelledBy}
      data-cinematic-hero
      data-state={state}
      data-visible="true"
      className={className}
    >
      {/* Without JavaScript the entrance cannot run, so show the finished composition. */}
      <noscript
        dangerouslySetInnerHTML={{
          __html:
            '<style>[data-cinematic-hero] [data-enter]{opacity:1!important;transform:none!important}</style>',
        }}
      />
      {children}
    </section>
  );
}
