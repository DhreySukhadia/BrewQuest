'use client';

import React, { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { cn } from '@/lib/utils';

const APP_NAV_LINKS = [
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'Discover', href: '/coffees' },
  { label: 'Brew Log', href: '/brew-log' },
  { label: 'Passport', href: '/passport' },
  { label: 'Profile', href: '/profile' },
] as const;

function isRouteActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Authenticated BrewQuest editorial shell: warm parchment canvas, understated navigation,
 * and a live Better Auth sign-out control.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const menuId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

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

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await authClient.signOut();
    } finally {
      router.replace('/login');
      router.refresh();
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F1EA] text-[#2B1D14]">
      <header className="sticky top-0 z-40 border-b border-[#5A3924]/15 bg-[#F7F1EA]/90 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-5 md:px-10">
          <Link
            href="/dashboard"
            className="font-display text-headline-sm tracking-tight text-[#2B1D14] transition-opacity hover:opacity-80"
          >
            BrewQuest
          </Link>

          <nav aria-label="Application" className="hidden items-center gap-7 md:flex">
            {APP_NAV_LINKS.map((link) => {
              const active = isRouteActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative py-1 text-sm font-medium transition-colors',
                    active ? 'text-[#2B1D14]' : 'text-[#5A3924]/75 hover:text-[#2B1D14]',
                  )}
                >
                  {link.label}
                  {active ? (
                    <span
                      aria-hidden
                      className="absolute inset-x-0 -bottom-1 h-[2px] rounded-full bg-[#B88646]"
                    />
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-4 md:flex">
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="rounded-sm bg-[#EFE5D8] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#5A3924] transition-colors hover:bg-[#5A3924] hover:text-[#F7F1EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88646] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>

          <button
            type="button"
            className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-sm text-[#2B1D14] transition-colors hover:bg-[#EFE5D8] md:hidden"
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
          className="border-t border-[#5A3924]/15 bg-[#EFE5D8]/70 md:hidden"
        >
          <nav aria-label="Mobile application" className="flex flex-col px-5 py-4">
            {APP_NAV_LINKS.map((link) => {
              const active = isRouteActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    'flex items-center justify-between border-b border-[#5A3924]/10 py-3.5 text-sm font-medium transition-colors',
                    active ? 'text-[#2B1D14]' : 'text-[#5A3924]/80 hover:text-[#2B1D14]',
                  )}
                >
                  <span>{link.label}</span>
                  {active ? (
                    <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#B88646]" />
                  ) : null}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="mt-4 w-full rounded-sm bg-[#2B1D14] px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-[#F7F1EA] transition-colors hover:bg-[#5A3924] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 md:px-10 md:py-12">
        {children}
      </main>
    </div>
  );
}
