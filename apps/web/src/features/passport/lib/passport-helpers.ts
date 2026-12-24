import type { PassportCardLevel } from '@/lib/api/types';

const PASSPORT_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export function formatPassportDate(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return PASSPORT_DATE_FORMATTER.format(date);
}

export function getNextLevelHint(level: PassportCardLevel, brewCount: number): string {
  if (level === 'DISCOVERED') {
    const remaining = Math.max(1, 5 - brewCount);
    return `${remaining} more ${remaining === 1 ? 'brew' : 'brews'} to Familiar`;
  }
  if (level === 'FAMILIAR') {
    const remaining = Math.max(1, 20 - brewCount);
    return `${remaining} more ${remaining === 1 ? 'brew' : 'brews'} to Signature`;
  }
  return 'Signature milestone reached';
}

export function toProgressPercent(current: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((current / total) * 100)));
}
