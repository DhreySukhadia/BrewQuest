import { cn } from '@/lib/utils';

export type ButtonVariant =
  'primary' | 'secondary' | 'outline' | 'ghost' | 'caramel' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

const baseStyles =
  'inline-flex items-center justify-center font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] select-none';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary-container text-primary-foreground hover:bg-primary shadow-sm',
  secondary: 'bg-secondary text-secondary-foreground hover:bg-muted',
  outline:
    'border border-border bg-background text-foreground hover:bg-muted hover:text-foreground',
  ghost: 'text-foreground hover:bg-muted hover:text-foreground',
  caramel: 'bg-accent text-accent-foreground hover:bg-accent/90 shadow-sm shadow-accent/20',
  destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
};

const sizes: Record<ButtonSize, string> = {
  // `sm` is too small to tap comfortably, so keep it for desktop-only controls.
  sm: 'h-8 px-3 text-xs rounded-sm gap-1.5',
  // At least 44px tall on phones.
  md: 'h-10 max-md:min-h-11 px-4 text-sm rounded-sm gap-2',
  lg: 'h-12 px-6 text-base rounded-sm gap-2.5',
};

/**
 * Button classes. Kept outside the client `Button` module so server components can style
 * links (e.g. `<Link>`) as buttons without nesting a <button> inside an anchor.
 */
export function buttonVariants({
  variant = 'primary',
  size = 'md',
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(baseStyles, variants[variant], sizes[size], className);
}
