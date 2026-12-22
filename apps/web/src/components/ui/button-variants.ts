import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'caramel';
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
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-md gap-1.5',
  md: 'h-10 px-4 text-sm rounded-lg gap-2',
  lg: 'h-12 px-6 text-base rounded-lg gap-2.5',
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
