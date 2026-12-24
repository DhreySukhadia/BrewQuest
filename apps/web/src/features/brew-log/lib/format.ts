import type { Coffee } from '@/lib/api/types';

const DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const DATE_TIME = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const SHORT_DATE_TIME = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export const formatBrewDate = (iso: string) => DATE.format(new Date(iso));
export const formatBrewDateTime = (iso: string | Date) => DATE_TIME.format(new Date(iso));

/** `Dec 25, 2026, 1:29 AM`, for tight spaces. */
export const formatShortDateTime = (date: Date) => SHORT_DATE_TIME.format(date);

/** `45 sec`, `3 min 10 sec`, `16 hr`. */
export function formatDuration(totalSeconds: number): string {
  const parts = [
    [Math.floor(totalSeconds / 3600), 'hr'],
    [Math.floor((totalSeconds % 3600) / 60), 'min'],
    [totalSeconds % 60, 'sec'],
  ] as const;
  return parts
    .filter(([value]) => value > 0)
    .map(([value, unit]) => `${value} ${unit}`)
    .join(' ');
}

export function coffeeHref({ id, source }: Pick<Coffee, 'id' | 'source'>): string {
  return source === 'USER_CUSTOM' ? `/coffees/custom/${id}` : `/coffees/${id}`;
}
