/** Counts that badges are earned from, all derived from a user's brew logs and cards. */
export interface PassportProgress {
  /** All brew logs, including private custom coffees. */
  logs: number;
  /** Distinct catalog coffees logged. */
  cards: number;
  /** Distinct roasters among cards. */
  roasters: number;
  /** Distinct brew methods across all logs, including private custom coffees. */
  methods: number;
  /** Distinct FLAVOR attributes among cards. */
  flavors: number;
  /** Cards for instant coffees. */
  instantCards: number;
}

/** Codes are stored in passport_badge (at most 40 characters), so never rename one. */
export const PASSPORT_BADGES = [
  { code: 'FIRST_CUP', metric: 'logs', target: 1 },
  { code: 'COLLECTOR_5', metric: 'cards', target: 5 },
  { code: 'COLLECTOR_10', metric: 'cards', target: 10 },
  { code: 'ROASTERS_3', metric: 'roasters', target: 3 },
  { code: 'ROASTERS_6', metric: 'roasters', target: 6 },
  { code: 'METHODS_3', metric: 'methods', target: 3 },
  { code: 'METHODS_6', metric: 'methods', target: 6 },
  { code: 'FLAVORS_3', metric: 'flavors', target: 3 },
  { code: 'FLAVORS_6', metric: 'flavors', target: 6 },
  { code: 'INSTANT_3', metric: 'instantCards', target: 3 },
] as const satisfies readonly {
  code: string;
  metric: keyof PassportProgress;
  target: number;
}[];

export type PassportBadgeCode = (typeof PASSPORT_BADGES)[number]['code'];

export function earnedBadgeCodes(progress: PassportProgress): PassportBadgeCode[] {
  return PASSPORT_BADGES.filter(({ metric, target }) => progress[metric] >= target).map(
    ({ code }) => code,
  );
}

export type PassportCardLevel = 'DISCOVERED' | 'FAMILIAR' | 'SIGNATURE';

export function cardLevel(brewCount: number): PassportCardLevel {
  if (brewCount >= 20) return 'SIGNATURE';
  if (brewCount >= 5) return 'FAMILIAR';
  return 'DISCOVERED';
}
