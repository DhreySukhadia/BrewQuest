/**
 * Public site navigation. Every destination is an existing route or a landing-page section,
 * so links work from any public page (e.g. `/privacy` → `/#discover`).
 */
export const publicNavLinks = [
  { label: 'About', href: '/#about' },
  { label: 'Discover', href: '/#discover' },
  { label: 'Our experience', href: '/#experience' },
] as const;

export const authLinks = {
  login: { label: 'Log in', href: '/login' },
  register: { label: 'Create account', href: '/register' },
} as const;

export const legalLinks = [
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms of Service', href: '/terms' },
] as const;
