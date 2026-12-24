/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: 'hsl(var(--background) / <alpha-value>)',
        foreground: 'hsl(var(--foreground) / <alpha-value>)',
        card: {
          DEFAULT: 'hsl(var(--card) / <alpha-value>)',
          foreground: 'hsl(var(--card-foreground) / <alpha-value>)',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover) / <alpha-value>)',
          foreground: 'hsl(var(--popover-foreground) / <alpha-value>)',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary) / <alpha-value>)',
          foreground: 'hsl(var(--primary-foreground) / <alpha-value>)',
          container: 'hsl(var(--primary-container) / <alpha-value>)',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary) / <alpha-value>)',
          foreground: 'hsl(var(--secondary-foreground) / <alpha-value>)',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted) / <alpha-value>)',
          foreground: 'hsl(var(--muted-foreground) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent) / <alpha-value>)',
          foreground: 'hsl(var(--accent-foreground) / <alpha-value>)',
          container: 'hsl(var(--accent-container) / <alpha-value>)',
        },
        outline: 'hsl(var(--outline) / <alpha-value>)',
        destructive: {
          DEFAULT: 'hsl(var(--destructive) / <alpha-value>)',
          foreground: 'hsl(var(--destructive-foreground) / <alpha-value>)',
        },
        border: 'hsl(var(--border) / <alpha-value>)',
        input: 'hsl(var(--input) / <alpha-value>)',
        ring: 'hsl(var(--ring) / <alpha-value>)',

        // BrewQuest Coffee Theme Color Scale
        coffee: {
          50: '#FDFBF7',
          100: '#F5EFE6',
          200: '#ECE5DB',
          300: '#DDD4C8',
          400: '#C7B6A3',
          500: '#A89B93',
          600: '#7E3F1F',
          700: '#5F2D14',
          800: '#382821',
          900: '#261B16',
          950: '#19100C',
        },
        espresso: 'hsl(var(--coffee-espresso) / <alpha-value>)',
        caramel: 'hsl(var(--coffee-caramel) / <alpha-value>)',
        roast: 'hsl(var(--coffee-roast) / <alpha-value>)',
        cream: 'hsl(var(--coffee-cream) / <alpha-value>)',
        parchment: 'hsl(var(--coffee-parchment) / <alpha-value>)',
        'coffee-brown': 'hsl(var(--coffee-brown) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'Quicksand', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Fraunces', 'Georgia', 'serif'],
      },
      fontSize: {
        // Stitch editorial type scale (named tokens alongside the default scale)
        display: ['3.5rem', { lineHeight: '4rem', letterSpacing: '-0.02em', fontWeight: '400' }],
        'display-mobile': [
          '2.375rem',
          { lineHeight: '2.75rem', letterSpacing: '-0.01em', fontWeight: '400' },
        ],
        'headline-lg': [
          '2.5rem',
          { lineHeight: '3rem', letterSpacing: '-0.015em', fontWeight: '400' },
        ],
        'headline-lg-mobile': [
          '1.75rem',
          { lineHeight: '2.25rem', letterSpacing: '-0.01em', fontWeight: '400' },
        ],
        'headline-md': [
          '1.75rem',
          { lineHeight: '2.25rem', letterSpacing: '-0.01em', fontWeight: '500' },
        ],
        'headline-sm': ['1.375rem', { lineHeight: '1.875rem', fontWeight: '500' }],
        'title-lg': [
          '1.125rem',
          { lineHeight: '1.625rem', letterSpacing: '-0.01em', fontWeight: '600' },
        ],
        'title-md': ['1rem', { lineHeight: '1.5rem', fontWeight: '600' }],
        'body-lg': ['1.0625rem', { lineHeight: '1.75rem', letterSpacing: '0.005em' }],
        'body-md': ['0.9375rem', { lineHeight: '1.5rem', letterSpacing: '0.01em' }],
        'body-sm': ['0.8125rem', { lineHeight: '1.25rem', letterSpacing: '0.015em' }],
        'label-lg': ['0.75rem', { lineHeight: '1rem', letterSpacing: '0.08em', fontWeight: '600' }],
        'label-md': [
          '0.6875rem',
          { lineHeight: '0.875rem', letterSpacing: '0.1em', fontWeight: '500' },
        ],
        'label-sm': [
          '0.625rem',
          { lineHeight: '0.75rem', letterSpacing: '0.12em', fontWeight: '600' },
        ],
        xs: ['0.75rem', { lineHeight: '1rem' }],
        sm: ['0.875rem', { lineHeight: '1.25rem' }],
        base: ['1rem', { lineHeight: '1.5rem' }],
        lg: ['1.125rem', { lineHeight: '1.75rem' }],
        xl: ['1.25rem', { lineHeight: '1.75rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
        '4xl': ['2.25rem', { lineHeight: '2.5rem' }],
        '5xl': ['3rem', { lineHeight: '1' }],
        '6xl': ['3.75rem', { lineHeight: '1' }],
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: {
        coffee: '0 10px 30px -10px rgba(126, 63, 31, 0.15)',
        glow: '0 0 25px 2px rgba(220, 136, 25, 0.25)',
        // Stitch elevation levels 2 (hover/floating) and 3 (overlays)
        raised: '0 8px 24px -4px rgba(43, 29, 20, 0.06), 0 2px 6px -1px rgba(43, 29, 20, 0.04)',
        overlay: '0 24px 48px -12px rgba(43, 29, 20, 0.12), 0 4px 12px -2px rgba(43, 29, 20, 0.05)',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' } },
        'rise-in': { from: { opacity: '0', transform: 'translate3d(0, 12px, 0)' } },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out both',
        'rise-in': 'rise-in 320ms cubic-bezier(0.22, 1, 0.36, 1) both',
      },
      spacing: {
        18: '4.5rem',
        22: '5.5rem',
        28: '7rem',
        36: '9rem',
      },
      screens: {
        xs: '475px',
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
        '2xl': '1536px',
      },
    },
  },
  plugins: [],
};
