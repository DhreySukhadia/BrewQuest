'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { markStartupComplete } from './startup-signal';

/** Stage 1: progress runs from 0% to 100% over exactly this long. */
const LOAD_MS = 3000;
/** Brief beat at 100% before the reveal begins. */
const HOLD_MS = 200;
/** Stage 2: the door halves slide apart. */
const DOOR_MS = 1150;
/**
 * The loader stays put while the doors start to part, then fades in place (no movement, no
 * scaling) so it is gone just before the doors clear the viewport.
 */
const LOADER_FADE_DELAY_MS = 150;
const LOADER_FADE_MS = 600;
/** Ease-in-out quart: a weighted, cinematic open with no overshoot or bounce. */
const DOOR_EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
/** Reduced motion: the whole overlay simply fades away. */
const REDUCED_FADE_MS = 300;

const RING_RADIUS = 42;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/** Set once the intro has started, so it plays once per browser session (tab), not per load. */
const SEEN_KEY = 'brewquest:startup-seen';

/** Covers client-side navigation, and a whole page load when sessionStorage is unavailable. */
let hasPlayed = false;

function hasSeenStartup() {
  if (hasPlayed) return true;
  try {
    return window.sessionStorage.getItem(SEEN_KEY) !== null;
  } catch {
    return false;
  }
}

function rememberStartup() {
  hasPlayed = true;
  try {
    window.sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Storage blocked: `hasPlayed` still covers this page load.
  }
}

/**
 * The server can't know whether the intro has been seen, so it always sends the overlay. This runs
 * as the HTML is parsed, before the overlay can paint, and lets CSS hide it on a refresh.
 */
const HIDE_IF_SEEN_SCRIPT = `try{if(sessionStorage.getItem('${SEEN_KEY}')!==null)document.documentElement.dataset.startup='seen'}catch(e){}`;

/** Layout effects don't run on the server, where React would warn about them. */
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

type Phase = 'loading' | 'opening' | 'done';

/** Gentle ease so progress starts and lands softly; ring and percentage share this value. */
const easeInOutSine = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;

/**
 * Full-screen BrewQuest entrance. Two full-width panels (parchment above, deep espresso below)
 * cover the viewport while the three-bean loader and caramel progress ring run on top of them.
 * On completion the panels part vertically like doors, revealing the page already rendered
 * underneath, while the loader fades out in place.
 *
 * Layering inside the fixed overlay: panels first, loader layer after (a sibling, never a child of
 * a panel), so the panel transforms cannot move the loader.
 */
export function StartupAnimation() {
  // The first render has to match the server's, so sessionStorage is only read after it.
  const [phase, setPhase] = useState<Phase>(() => (hasPlayed ? 'done' : 'loading'));
  /** Decided once per mount: null until then. */
  const skipRef = useRef<boolean | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);

  // Before paint, so a skipped intro never shows, whether the page was refreshed or navigated to.
  useBrowserLayoutEffect(() => {
    if (skipRef.current !== null) return;
    skipRef.current = hasSeenStartup();
    if (skipRef.current) setPhase('done');
  }, []);

  useEffect(() => {
    if (skipRef.current) return;
    rememberStartup();

    const timers: number[] = [];
    let frame = 0;
    let onLoad: (() => void) | null = null;
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));

    /** Runs `fn` once the document (images, fonts, styles) has finished loading. */
    const whenPageLoaded = (fn: () => void) => {
      if (document.readyState === 'complete') {
        fn();
        return;
      }
      onLoad = () => {
        onLoad = null;
        fn();
      };
      window.addEventListener('load', onLoad, { once: true });
    };

    const render = (progress: number) => {
      ringRef.current?.style.setProperty(
        'stroke-dashoffset',
        String(RING_CIRCUMFERENCE * (1 - progress)),
      );
      if (percentRef.current) percentRef.current.textContent = `${Math.round(progress * 100)}%`;
    };

    // Keep the page underneath from scrolling while it is covered (without hiding the
    // scrollbar, which would shift the layout as the doors open).
    const overlay = overlayRef.current;
    const blockScroll = (event: Event) => event.preventDefault();
    overlay?.addEventListener('wheel', blockScroll, { passive: false });
    overlay?.addEventListener('touchmove', blockScroll, { passive: false });

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // No movement: the whole overlay fades away once the page is ready.
      setReducedMotion(true);
      render(1);
      whenPageLoaded(() => {
        setPhase('opening');
        later(() => setPhase('done'), REDUCED_FADE_MS);
      });
    } else {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min((now - start) / LOAD_MS, 1);
        render(easeInOutSine(t));
        if (t < 1) {
          frame = requestAnimationFrame(tick);
          return;
        }
        // Completion = progress at 100% AND the page underneath fully loaded. The ring holds at
        // 100% if the page is still loading, so the doors never reveal a half-loaded page.
        whenPageLoaded(() => {
          later(() => setPhase('opening'), HOLD_MS);
          later(() => setPhase('done'), HOLD_MS + DOOR_MS);
        });
      };
      frame = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(frame);
      timers.forEach((id) => window.clearTimeout(id));
      if (onLoad) window.removeEventListener('load', onLoad);
      overlay?.removeEventListener('wheel', blockScroll);
      overlay?.removeEventListener('touchmove', blockScroll);
    };
  }, []);

  // Tell waiting components (e.g. the landing intro) the page is now fully uncovered.
  useEffect(() => {
    if (phase === 'done') markStartupComplete();
  }, [phase]);

  if (phase === 'done') return null;

  const opening = phase === 'opening';
  const doorsOpen = opening && !reducedMotion;
  const doorTransition = `transform ${DOOR_MS}ms ${DOOR_EASE}`;

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: HIDE_IF_SEEN_SCRIPT }} />
      <div
        ref={overlayRef}
        data-startup-overlay
        aria-hidden="true"
        className="startup-failsafe fixed inset-0 z-[100] overflow-hidden"
        style={{
          pointerEvents: opening ? 'none' : 'auto',
          opacity: reducedMotion && opening ? 0 : 1,
          transition: reducedMotion ? `opacity ${REDUCED_FADE_MS}ms ease` : undefined,
        }}
      >
        {/* Without JavaScript the intro can't run, so never let it cover the page. */}
        <noscript
          dangerouslySetInnerHTML={{
            __html: '<style>[data-startup-overlay]{display:none!important}</style>',
          }}
        />

        {/* The door: the loader's background while loading, then the reveal. Each half overlaps the
          centre by 1px so no seam of the page shows through on odd viewport heights. Transforms
          are vertical only (translate3d keeps them on the compositor). */}
        <div
          className="bg-parchment absolute inset-x-0 top-0 h-[calc(50%+1px)] will-change-transform"
          style={{
            transform: doorsOpen ? 'translate3d(0, -100%, 0)' : 'translate3d(0, 0, 0)',
            transition: doorTransition,
          }}
        />
        <div
          className="bg-espresso absolute inset-x-0 bottom-0 h-[calc(50%+1px)] will-change-transform"
          style={{
            transform: doorsOpen ? 'translate3d(0, 100%, 0)' : 'translate3d(0, 0, 0)',
            transition: doorTransition,
          }}
        />

        {/* Bean loader — transparent layer above both panels, pinned to the viewport centre.
          It is a sibling of the panels, so their transforms never move it. */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center"
          style={{
            opacity: doorsOpen ? 0 : 1,
            transition: `opacity ${LOADER_FADE_MS}ms ease ${LOADER_FADE_DELAY_MS}ms`,
          }}
        >
          <div className="relative aspect-square w-[min(40vw,10rem)]">
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90">
              <circle
                cx="50"
                cy="50"
                r={RING_RADIUS}
                fill="none"
                strokeWidth="1"
                className="stroke-coffee-brown"
              />
              <circle
                ref={ringRef}
                cx="50"
                cy="50"
                r={RING_RADIUS}
                fill="none"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={RING_CIRCUMFERENCE}
                className="stroke-caramel"
              />
            </svg>
            {!imageFailed && (
              <Image
                src="/brand/startup-beans.png"
                alt=""
                width={880}
                height={742}
                priority
                sizes="(min-width: 640px) 9rem, 33vw"
                onError={() => setImageFailed(true)}
                className="absolute left-1/2 top-1/2 h-auto w-[55%] -translate-x-1/2 -translate-y-1/2 select-none"
                draggable={false}
              />
            )}
            {/* Positioned out of flow so the ring and beans sit at the exact viewport centre. */}
            <span
              ref={percentRef}
              className="text-label-lg text-parchment/60 absolute left-1/2 top-full mt-4 -translate-x-1/2 font-sans tabular-nums"
            >
              0%
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
