'use client';

import React from 'react';

/** Glide length: longer trips take a little longer, within these bounds. */
const MIN_DURATION_MS = 900;
const MAX_DURATION_MS = 1500;
const MS_PER_PX = 1.1;

/** Ease-in-out (quint): a soft start, an unhurried middle and a long settle onto the target. */
const ease = (t: number) => (t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2);

/** User input that should take scrolling back from the glide. */
const INTERRUPT_EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

export interface SmoothScrollLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Id of the element to land on; it is placed just under the sticky site header. */
  targetId: string;
}

/**
 * An in-page link that glides to its target instead of jumping. Keeps a real `#id` href, so it
 * still works without JavaScript, in new tabs and with modifier-clicks. Jumps straight there when
 * the visitor prefers reduced motion, and stops gliding as soon as they scroll themselves.
 */
export function SmoothScrollLink({ targetId, onClick, children, ...props }: SmoothScrollLinkProps) {
  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const target = document.getElementById(targetId);
    if (!target) return;
    event.preventDefault();

    const header = document.querySelector('header');
    const headerHeight = header ? header.getBoundingClientRect().height : 0;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const from = window.scrollY;
    const to = Math.min(
      maxScroll,
      Math.max(0, target.getBoundingClientRect().top + from - headerHeight),
    );
    const land = () => target.focus({ preventScroll: true });

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.scrollTo(0, to);
      land();
      return;
    }

    const distance = to - from;
    const duration = Math.min(
      MAX_DURATION_MS,
      Math.max(MIN_DURATION_MS, Math.abs(distance) * MS_PER_PX),
    );
    let start = 0;
    let frame = 0;

    const stop = () => {
      cancelAnimationFrame(frame);
      INTERRUPT_EVENTS.forEach((type) => window.removeEventListener(type, stop));
    };
    const step = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / duration);
      window.scrollTo(0, from + distance * ease(t));
      if (t < 1) {
        frame = requestAnimationFrame(step);
      } else {
        stop();
        land();
      }
    };

    INTERRUPT_EVENTS.forEach((type) => window.addEventListener(type, stop, { passive: true }));
    frame = requestAnimationFrame(step);
  };

  return (
    <a href={`#${targetId}`} onClick={handleClick} {...props}>
      {children}
    </a>
  );
}
