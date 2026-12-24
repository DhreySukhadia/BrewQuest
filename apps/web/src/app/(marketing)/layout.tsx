import React from 'react';
import { Navbar, SiteFooter, StartupAnimation } from '@/components';

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      {/* Brand entrance; plays once per browser session, over the already-rendered page. */}
      <StartupAnimation />
      <Navbar />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
