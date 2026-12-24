import type { Attribute, AttributeCategory, ExperienceTier } from '@/lib/api/types';
import { ATTRIBUTE_CATEGORY_LABELS } from '@/lib/brewquest-labels';

export const MAX_TASTE_SELECTION = 10;

export const ONBOARDING_PERSONAS: readonly ExperienceTier[] = [
  'BEGINNER',
  'INSTANT_LOVER',
  'EXPLORER',
  'ENTHUSIAST',
];

export const ONBOARDING_CATEGORY_ORDER: readonly AttributeCategory[] = [
  'FLAVOR',
  'AROMA',
  'BODY',
  'ACIDITY',
  'SWEETNESS',
  'BITTERNESS',
  'FINISH',
  'OTHER',
];

export const ONBOARDING_STEPS = [
  { step: 1, label: 'Experience' },
  { step: 2, label: 'What you enjoy' },
  { step: 3, label: 'Not for you' },
  { step: 4, label: 'Your Coffee DNA' },
] as const;

export type OnboardingStepNumber = (typeof ONBOARDING_STEPS)[number]['step'];

export interface AttributeGroup {
  category: AttributeCategory;
  label: string;
  description: string;
  items: Attribute[];
}

export function groupAttributesForOnboarding(
  attributes: readonly Attribute[],
): AttributeGroup[] {
  const buckets = new Map<AttributeCategory, Attribute[]>();

  for (const attr of attributes) {
    const list = buckets.get(attr.category) ?? [];
    list.push(attr);
    buckets.set(attr.category, list);
  }

  return ONBOARDING_CATEGORY_ORDER.filter((category) => buckets.has(category)).map((category) => ({
    category,
    label: ATTRIBUTE_CATEGORY_LABELS[category].label,
    description: ATTRIBUTE_CATEGORY_LABELS[category].description,
    items: [...(buckets.get(category) ?? [])].sort((a, b) => a.name.localeCompare(b.name)),
  }));
}
