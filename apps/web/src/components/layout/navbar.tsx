'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { buttonVariants } from '../ui/button-variants';
import { authLinks, publicNavLinks } from './site-links';

/**
 * True while the header sits over the landing page's cinematic intro (`[data-cinematic-hero]`),
 * so the bar can take on the intro's espresso colour and hand back to the site colours once the
 * intro has scrolled out from under it. False on pages without the intro.
 */
function useOverCinematicHero(headerRef: React.RefObject<HTMLElement>) {
  const pathname = usePathname();
  const [overHero, setOverHero] = useState(false);

  useEffect(() => {
    const header = headerRef.current;
    const hero = document.querySelector<HTMLElement>('[data-cinematic-hero]');
    if (!header || !hero) {
      setOverHero(false);
      return;
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      setOverHero(hero.getBoundingClientRect().bottom > header.offsetHeight);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [headerRef, pathname]);

  return overHero;
}

/** Public site navigation (marketing and legal pages). */
export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const menuId = useId();
  const headerRef = useRef<HTMLElement>(null);
  // The open mobile menu is a light sheet, so the bar returns to its light colours with it.
  const onHero = useOverCinematicHero(headerRef) && !isOpen;
  // On the login and register pages, the button for the page you're already on is left out.
  const pathname = usePathname();
  const showLogin = pathname !== authLinks.login.href;
  const showRegister = pathname !== authLinks.register.href;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    const desktop = window.matchMedia('(min-width: 768px)');
    const onResize = () => desktop.matches && setIsOpen(false);
    window.addEventListener('keydown', onKeyDown);
    desktop.addEventListener('change', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      desktop.removeEventListener('change', onResize);
    };
  }, [isOpen]);

  const close = () => setIsOpen(false);

  return (
    <header
      ref={headerRef}
      data-tone={onHero ? 'hero' : 'site'}
      // Over the intro the bar uses the intro's top-edge espresso, so the two read as one surface.
      className="bg-background/90 group sticky top-0 z-50 w-full shadow-[0_1px_8px_rgba(43,29,20,0.04)] backdrop-blur-md transition-[background-color,box-shadow] duration-500 data-[tone=hero]:bg-[#1a100c] data-[tone=hero]:shadow-none"
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 md:px-12">
        <Link
          href="/"
          onClick={close}
          className="font-display text-headline-sm text-primary tracking-tight transition-[color,opacity] duration-500 hover:opacity-80 group-data-[tone=hero]:text-[#f7f1ea]"
        >
          BrewQuest
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {publicNavLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-label-lg text-muted-foreground hover:text-foreground uppercase transition-colors duration-500 group-data-[tone=hero]:text-[#efe5d8]/70 group-data-[tone=hero]:hover:text-[#f7f1ea]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-6 md:flex">
          {showLogin ? (
            <Link
              href={authLinks.login.href}
              className="text-body-md text-muted-foreground hover:text-foreground transition-colors duration-500 group-data-[tone=hero]:text-[#efe5d8]/80 group-data-[tone=hero]:hover:text-[#f7f1ea]"
            >
              {authLinks.login.label}
            </Link>
          ) : null}
          {showRegister ? (
            <Link
              href={authLinks.register.href}
              className={buttonVariants({
                size: 'md',
                className:
                  'text-body-md rounded-sm px-5 group-data-[tone=hero]:bg-[#f7f1ea] group-data-[tone=hero]:text-[#2b1d14] group-data-[tone=hero]:hover:bg-[#efe5d8]',
              })}
            >
              {authLinks.register.label}
            </Link>
          ) : null}
        </div>

        <button
          type="button"
          className="text-primary hover:bg-secondary -mr-2 inline-flex h-11 w-11 items-center justify-center rounded-sm transition-colors duration-500 group-data-[tone=hero]:text-[#f7f1ea] group-data-[tone=hero]:hover:bg-white/10 md:hidden"
          aria-expanded={isOpen}
          aria-controls={menuId}
          aria-label={isOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setIsOpen((open) => !open)}
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden
          >
            {isOpen ? (
              <path strokeLinecap="round" strokeWidth={1.5} d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path strokeLinecap="round" strokeWidth={1.5} d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      <div
        id={menuId}
        hidden={!isOpen}
        className="border-border/60 bg-background border-t md:hidden"
      >
        <nav aria-label="Mobile" className="flex flex-col px-5 py-4">
          {publicNavLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={close}
              className="text-label-lg text-muted-foreground hover:text-foreground border-border/60 border-b py-4 uppercase"
            >
              {link.label}
            </Link>
          ))}
          <div className="flex flex-col gap-3 pt-5">
            {showRegister ? (
              <Link
                href={authLinks.register.href}
                onClick={close}
                className={buttonVariants({ size: 'lg', className: 'text-body-md rounded-sm' })}
              >
                {authLinks.register.label}
              </Link>
            ) : null}
            {showLogin ? (
              <Link
                href={authLinks.login.href}
                onClick={close}
                className={buttonVariants({
                  variant: 'secondary',
                  size: 'lg',
                  className: 'text-body-md rounded-sm',
                })}
              >
                {authLinks.login.label}
              </Link>
            ) : null}
          </div>
        </nav>
      </div>
    </header>
  );
}
