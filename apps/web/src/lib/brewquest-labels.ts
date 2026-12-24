import type {
  AttributeCategory,
  BrewMethod,
  CoffeeDnaStage,
  CoffeeFormat,
  ExperienceTier,
  PassportBadgeCode,
  PassportCardLevel,
} from './api/types';

export interface LabelCopy {
  label: string;
  description: string;
}

/** Names match the personas on the landing page. */
export const EXPERIENCE_TIER_LABELS: Record<ExperienceTier, LabelCopy> = {
  BEGINNER: {
    label: 'Beginner',
    description: 'New to coffee beyond the basics, and happy to take it one cup at a time.',
  },
  INSTANT_LOVER: {
    label: 'Instant Coffee Lover',
    description: 'You love a quick, comforting cup, with no equipment required.',
  },
  EXPLORER: {
    label: 'Explorer',
    description: 'You want new origins, new flavours and new ways to brew.',
  },
  ENTHUSIAST: {
    label: 'Enthusiast',
    description: 'Ratios, grind sizes and extraction are part of the joy.',
  },
};

export const COFFEE_FORMAT_LABELS: Record<CoffeeFormat, LabelCopy> = {
  INSTANT: { label: 'Instant', description: 'Just add hot water or milk.' },
  WHOLE_BEAN: { label: 'Whole bean', description: 'Sold as beans to grind fresh.' },
  GROUND: { label: 'Ground', description: 'Already ground and ready to brew.' },
};

export const BREW_METHOD_LABELS: Record<BrewMethod, LabelCopy> = {
  INSTANT: { label: 'Instant', description: 'Stirred straight into hot water or milk.' },
  SOUTH_INDIAN_FILTER: {
    label: 'South Indian filter',
    description: 'A slow, strong decoction, usually served with hot milk.',
  },
  CAFE_ORDER: { label: 'Café order', description: 'A cup someone else made for you.' },
  ESPRESSO: { label: 'Espresso', description: 'Short and concentrated, brewed under pressure.' },
  POUR_OVER: { label: 'Pour-over', description: 'Water poured slowly through a paper filter.' },
  FRENCH_PRESS: { label: 'French press', description: 'Steeped, then pressed. Full and rich.' },
  MOKA_POT: { label: 'Moka pot', description: 'A bold stovetop brew.' },
  AEROPRESS: { label: 'AeroPress', description: 'Steeped briefly, then pushed through a filter.' },
  COLD_BREW: { label: 'Cold brew', description: 'Steeped cold for hours. Smooth and mellow.' },
  OTHER: { label: 'Other', description: 'Any other way you like to make it.' },
};

export const ATTRIBUTE_CATEGORY_LABELS: Record<AttributeCategory, LabelCopy> = {
  FLAVOR: { label: 'Flavour', description: 'What it tastes of, such as chocolate or berries.' },
  AROMA: { label: 'Aroma', description: 'What you smell before the first sip.' },
  BODY: { label: 'Body', description: 'How light or heavy it feels in the mouth.' },
  ACIDITY: { label: 'Acidity', description: 'The bright, lively side of a cup.' },
  SWEETNESS: { label: 'Sweetness', description: 'Natural sweetness, before any sugar.' },
  BITTERNESS: { label: 'Bitterness', description: 'The dark, bold edge of a cup.' },
  FINISH: { label: 'Finish', description: 'What stays with you after you swallow.' },
  OTHER: { label: 'Character', description: 'Everything else that makes a coffee itself.' },
};

/** The API sets the level from the number of brews: 1, 5 and 20. */
export const PASSPORT_CARD_LEVEL_LABELS: Record<PassportCardLevel, LabelCopy> = {
  DISCOVERED: { label: 'Discovered', description: 'You have brewed this coffee.' },
  FAMILIAR: { label: 'Familiar', description: 'Brewed five times or more.' },
  SIGNATURE: { label: 'Signature', description: 'Brewed twenty times or more.' },
};

/** Private coffees count towards `FIRST_CUP` and the `METHODS_*` badges only. */
export const PASSPORT_BADGE_LABELS: Record<PassportBadgeCode, LabelCopy> = {
  FIRST_CUP: { label: 'First Cup', description: 'Log your first brew.' },
  COLLECTOR_5: { label: 'Collector', description: 'Collect 5 different coffees.' },
  COLLECTOR_10: { label: 'Curator', description: 'Collect 10 different coffees.' },
  ROASTERS_3: { label: 'Roaster Hopper', description: 'Try coffees from 3 roasters.' },
  ROASTERS_6: { label: 'Roaster Regular', description: 'Try coffees from 6 roasters.' },
  METHODS_3: { label: 'Many Ways to Brew', description: 'Brew with 3 different methods.' },
  METHODS_6: { label: 'Master of Methods', description: 'Brew with 6 different methods.' },
  FLAVORS_3: { label: 'Curious Palate', description: 'Collect coffees with 3 different flavours.' },
  FLAVORS_6: { label: 'Wide Palate', description: 'Collect coffees with 6 different flavours.' },
  INSTANT_3: { label: 'Instant Classic', description: 'Collect 3 different instant coffees.' },
};

/** The API sets the stage from the number of logs: 0, 1–4, 5–14 and 15 or more. */
export const COFFEE_DNA_STAGE_LABELS: Record<CoffeeDnaStage, LabelCopy> = {
  BASELINE: {
    label: 'A starting point',
    description: 'Based on what you told us. Log a brew to make it yours.',
  },
  FORMING: {
    label: 'Forming',
    description: 'Your first few cups are starting to show what you enjoy.',
  },
  TAKING_SHAPE: {
    label: 'Taking shape',
    description: 'Clear preferences are showing. Each new cup sharpens them.',
  },
  ESTABLISHED: {
    label: 'Established',
    description: 'A well-founded picture of your taste, still learning with every cup.',
  },
};

export type RatingValue = 1 | 2 | 3 | 4 | 5;

export const RATING_LABELS: Record<RatingValue, string> = {
  1: 'Not for me',
  2: 'Just okay',
  3: 'Enjoyed it',
  4: 'Really liked it',
  5: 'Loved it',
};

/** `[{ value, label }]` in the order above, ready for `<Select options={…}>`. */
export function labelOptions<K extends string>(
  labels: Record<K, LabelCopy>,
): { value: K; label: string }[] {
  return (Object.keys(labels) as K[]).map((value) => ({ value, label: labels[value].label }));
}
