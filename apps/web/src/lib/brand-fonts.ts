import { Fraunces, Quicksand } from 'next/font/google';

/*
 * The intended BrewQuest typography: Fraunces for editorial display, Quicksand for interface
 * text. Loaded only by the surfaces that opt in (the landing intro and the authentication pages);
 * the rest of the site keeps its current global fonts until a deliberate site-wide migration.
 * Defined once here so every opted-in surface shares the same font files.
 */
export const brandDisplayFont = Fraunces({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  variable: '--font-brand-display',
  display: 'swap',
});

export const brandSansFont = Quicksand({
  subsets: ['latin'],
  variable: '--font-brand-sans',
  display: 'swap',
});
