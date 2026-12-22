import React from 'react';
import { Navbar, SiteFooter } from '@/components';

/** Authentication pages share the public site's frame: the same navbar, canvas and footer. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 overflow-x-clip">{children}</main>
      <SiteFooter />
    </div>
  );
}
