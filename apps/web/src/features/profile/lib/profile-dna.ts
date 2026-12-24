import type { AttributeCategory } from '@/lib/api/types';

export const PROFILE_DIMENSION_ORDER: readonly AttributeCategory[] = [
  'BODY',
  'ACIDITY',
  'SWEETNESS',
  'BITTERNESS',
  'FLAVOR',
  'AROMA',
  'FINISH',
  'OTHER',
];

export const SCALED_DIMENSION_CATEGORIES = new Set<AttributeCategory>([
  'BODY',
  'ACIDITY',
  'SWEETNESS',
  'BITTERNESS',
]);

export const DIMENSION_SCALE_ANCHORS: Partial<
  Record<AttributeCategory, { low: string; high: string }>
> = {
  BODY: { low: 'Light', high: 'Full' },
  ACIDITY: { low: 'Soft', high: 'Bright' },
  SWEETNESS: { low: 'Dry', high: 'Sweet' },
  BITTERNESS: { low: 'Gentle', high: 'Bold' },
};

/** Same wording as the Dashboard strip so numbers are never overstated as exact percentages. */
export function describeInstantShare(share: number): string {
  if (share === 0) return 'None so far';
  if (share === 1) return 'Every cup';
  return share > 0.5 ? 'Most cups' : share === 0.5 ? 'Half your cups' : 'Some cups';
}

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}
