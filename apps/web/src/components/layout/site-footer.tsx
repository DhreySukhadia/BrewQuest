import React from 'react';
import Link from 'next/link';
import { authLinks, legalLinks, publicNavLinks } from './site-links';

const linkClass = 'text-body-sm text-muted-foreground hover:text-primary transition-colors';

/** Public site footer (marketing pages). */
export function SiteFooter() {
  return (
    <footer className="bg-card border-border/60 border-t">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-12 md:px-12">
        <div className="md:col-span-5">
          <Link href="/" className="font-display text-headline-md text-primary">
            BrewQuest
          </Link>
          <p className="text-body-md text-muted-foreground mt-4 max-w-sm">
            A personal coffee companion that helps you discover coffee, understand your taste and
            remember every brew.
          </p>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-10 sm:grid-cols-3 md:col-span-7">
          <div>
            <h2 className="text-label-md text-outline font-sans uppercase tracking-[0.1em]">
              BrewQuest
            </h2>
            <ul className="mt-4 space-y-3">
              <li>
                <Link href="/#about" className={linkClass}>
                  About BrewQuest
                </Link>
              </li>
              {publicNavLinks
                .filter((link) => link.href !== '/#about')
                .map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>

          <div>
            <h2 className="text-label-md text-outline font-sans uppercase tracking-[0.1em]">
              Account
            </h2>
            <ul className="mt-4 space-y-3">
              {Object.values(authLinks).map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-label-md text-outline font-sans uppercase tracking-[0.1em]">
              Support
            </h2>
            <ul className="mt-4 space-y-3">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
              {/* No help page or support contact exists yet; shown as information, not a link. */}
              <li className="text-body-sm text-outline">Help &amp; support — coming soon</li>
            </ul>
          </div>
        </nav>
      </div>

      <div className="border-border/60 border-t">
        <div className="text-body-sm text-outline mx-auto flex max-w-7xl flex-col gap-2 px-5 py-6 sm:flex-row sm:items-center sm:justify-between md:px-12">
          <p>© {new Date().getFullYear()} BrewQuest. Crafted for the curious palate.</p>
          <p className="font-display italic">Every great coffee journey starts with one cup.</p>
        </div>
      </div>
    </footer>
  );
}
