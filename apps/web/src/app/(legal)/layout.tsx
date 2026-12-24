import React from 'react';
import { Navbar, SiteFooter } from '@/components';

/** Legal pages share the public site's frame: the same navbar, canvas and footer. */
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 pb-20 pt-12 md:px-12 md:pb-28 md:pt-20">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
