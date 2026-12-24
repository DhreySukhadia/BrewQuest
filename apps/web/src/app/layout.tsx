import type { Metadata } from 'next';
import { Fraunces, Quicksand } from 'next/font/google';
import './globals.css';

// Unified BrewQuest typography: Quicksand for interface text, Fraunces for editorial display.
const quicksand = Quicksand({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'BrewQuest — Personal Coffee Companion',
  description:
    'Discover coffee roasts, record your brews, and grow a taste profile shaped around your palate.',
  icons: { icon: '/brand/brewquest-mark.png' },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${quicksand.variable} ${fraunces.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-background text-foreground min-h-screen font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
