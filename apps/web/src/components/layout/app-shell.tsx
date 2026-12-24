'use client';

import React, { useEffect, useId, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { cn } from '@/lib/utils';
import { useToast } from '../feedback/toast';
import { buttonVariants } from '../ui/button-variants';
import { CloseIcon, MenuIcon } from '../ui/icons';

const APP_NAV_LINKS = [
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'Discover', href: '/coffees' },
  { label: 'Brew Log', href: '/brew-log' },
  { label: 'Passport', href: '/passport' },
  { label: 'Profile', href: '/profile' },
] as const;

const SETTINGS_LINK = { label: 'Settings', href: '/settings' } as const;

const focusRing =
  'focus-visible:ring-ring rounded-sm focus-visible:outline-none focus-visible:ring-2';

function isRouteActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function DesktopLink({ label, href, active }: { label: string; href: string; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'text-body-md relative inline-flex h-11 items-center font-medium transition-colors',
        focusRing,
        active ? 'text-primary' : 'text-muted-foreground hover:text-primary',
      )}
    >
      {label}
      {active ? (
        <span aria-hidden className="bg-caramel absolute inset-x-0 bottom-1.5 h-0.5" />
      ) : null}
    </Link>
  );
}

/**
 * Frame of the signed-in app: header, navigation and sign out, on the same cream surface and
 * grid as the public pages. Must be inside `ToastProvider`.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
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
    const desktop = window.matchMedia('(min-width: 1024px)');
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
    const signedOut = await authClient.signOut().then(
      ({ error }) => !error,
      () => false,
    );
    if (signedOut) {
      router.replace('/login');
      router.refresh();
      return;
    }
    // The session cookie is still there, so /login would only send them back to the dashboard.
    setSigningOut(false);
    toast({
      variant: 'error',
      title: 'We couldn’t sign you out',
      description: 'Check your connection and try again.',
    });
  };

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <a
        href="#content"
        className="bg-primary-container text-primary-foreground text-body-md sr-only z-50 rounded-sm px-4 py-3 font-medium focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <header className="bg-background/95 border-border/70 sticky top-0 z-40 border-b backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 md:px-12">
          <Link
            href="/dashboard"
            className={cn(
              'font-display text-headline-sm text-primary flex h-11 items-center gap-3 font-normal tracking-tight transition-opacity hover:opacity-80',
              focusRing,
            )}
          >
            <Image
              src="/brand/brewquest-mark.png"
              alt=""
              width={208}
              height={352}
              sizes="24px"
              priority
              className="h-10 w-auto"
            />
            BrewQuest
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
            {APP_NAV_LINKS.map((link) => (
              <DesktopLink key={link.href} {...link} active={isRouteActive(pathname, link.href)} />
            ))}
          </nav>

          <div className="hidden items-center gap-6 lg:flex">
            <DesktopLink {...SETTINGS_LINK} active={isRouteActive(pathname, SETTINGS_LINK.href)} />
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className={buttonVariants({ variant: 'outline' })}
            >
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>

          <button
            type="button"
            className={cn(
              'text-primary hover:bg-secondary -mr-2 inline-flex h-11 w-11 items-center justify-center transition-colors lg:hidden',
              focusRing,
            )}
            aria-expanded={isOpen}
            aria-controls={menuId}
            aria-label={isOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setIsOpen((open) => !open)}
          >
            {isOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>

        <div
          id={menuId}
          hidden={!isOpen}
          className="border-border/70 bg-background max-h-[calc(100dvh-5rem)] overflow-y-auto border-t lg:hidden"
        >
          <nav aria-label="Main" className="flex flex-col px-5 pb-6 pt-2 md:px-12">
            {[...APP_NAV_LINKS, SETTINGS_LINK].map(({ label, href }) => {
              const active = isRouteActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    'border-border/60 text-body-lg flex min-h-12 items-center justify-between border-b py-3 font-medium transition-colors',
                    focusRing,
                    // Square, so the hairline under each row stays straight.
                    'rounded-none',
                    active ? 'text-primary' : 'text-muted-foreground hover:text-primary',
                  )}
                >
                  {label}
                  {active ? (
                    <span aria-hidden className="bg-caramel h-1.5 w-1.5 rounded-full" />
                  ) : null}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className={buttonVariants({ variant: 'outline', size: 'lg', className: 'mt-6' })}
            >
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </nav>
        </div>
      </header>

      <main
        id="content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-5 py-10 outline-none md:px-12 md:py-14"
      >
        {children}
      </main>
    </div>
  );
}
