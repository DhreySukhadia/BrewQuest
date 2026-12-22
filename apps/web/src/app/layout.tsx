import type { Metadata } from 'next';
import { EB_Garamond, Hanken_Grotesk } from 'next/font/google';
import './globals.css';

// Stitch typography: Hanken Grotesk for interface text, EB Garamond for editorial display.
const hankenGrotesk = Hanken_Grotesk({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const ebGaramond = EB_Garamond({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'BrewQuest - AI Coffee Recommendation Platform',
  description:
    'Discover coffee roasts, origins, and AI recommendations tailored to your taste profile.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${hankenGrotesk.variable} ${ebGaramond.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-background text-foreground min-h-screen font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
