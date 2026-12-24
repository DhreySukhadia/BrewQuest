import { AttributeCategory, BrewMethod, CoffeeFormat, ExperienceTier } from '@brewquest/db';

/**
 * Coffee DNA scoring: pure functions, no database access and no clock, so the same logs always
 * give the same result.
 *
 * Raise ENGINE_VERSION whenever `buildSnapshot` changes. Stored snapshots with another version
 * are rebuilt on their next read. Priors are applied on read, so changing them needs no new version.
 */
export const ENGINE_VERSION = 1;

const HALF_LIFE_DAYS = 90;
const MIN_RECENCY = 0.25;
const CUSTOM_COFFEE_TRUST = 0.6;
const DEFAULT_STRENGTH = 3;
const MAX_STRENGTH = 5;
/** How many full-strength logs a prior is worth. */
const PRIOR_WEIGHT = 2;
const ONBOARDING_PRIOR = 0.6;
const DAY_MS = 24 * 60 * 60 * 1000;

/** What each persona is assumed to like before there is evidence, by attribute name. */
export const PERSONA_BASELINES: Record<ExperienceTier, Record<string, number>> = {
  BEGINNER: {
    Approachable: 0.4,
    Smooth: 0.4,
    Balanced: 0.3,
    Mellow: 0.3,
    Chocolate: 0.3,
    Caramel: 0.3,
  },
  INSTANT_LOVER: {
    'Everyday Classic': 0.4,
    Approachable: 0.4,
    Creamy: 0.3,
    Smooth: 0.3,
    Caramel: 0.3,
    'Sweet Cocoa': 0.3,
  },
  EXPLORER: { Berry: 0.3, Citrus: 0.3, Floral: 0.3, Spiced: 0.3, Honeyed: 0.3, Bright: 0.3 },
  ENTHUSIAST: {
    Jasmine: 0.3,
    Bright: 0.3,
    Silky: 0.3,
    'Clean Finish': 0.3,
    Lingering: 0.3,
    Berry: 0.3,
  },
};

export interface DnaLog {
  id: string;
  coffeeId: string;
  rating: number;
  brewedAt: Date;
  brewMethod: BrewMethod;
}

export interface DnaCoffee {
  id: string;
  format: CoffeeFormat | null;
  isCustom: boolean;
  attributes: { id: string; strength: number | null }[];
}

/** The part of Coffee DNA that is derived from logs and stored. */
export interface DnaSnapshot {
  /** Per attribute ID: [signal, weight]. */
  evidence: Record<string, [signal: number, weight: number]>;
  logCount: number;
  /** Recency-weighted number of logs whose coffee has a known format. */
  totalWeight: number;
  instantWeight: number;
  favoriteMethod: BrewMethod | null;
}

/** Everything needed to judge a coffee for one user. */
export interface TasteProfile {
  persona: ExperienceTier;
  likedAttributeIds: string[];
  dislikedAttributeIds: string[];
  onboardedAt: Date | null;
  snapshot: DnaSnapshot;
}

export interface AttributeRef {
  id: string;
  name: string;
}

/** An attribute's prominence in one coffee, 0-1. */
export const strengthShare = (strength: number | null): number =>
  Math.min(Math.max(strength ?? DEFAULT_STRENGTH, 0), MAX_STRENGTH) / MAX_STRENGTH;

/** Short decimals survive the round trip through JSONB unchanged. */
const round = (value: number) => Math.round(value * 1e9) / 1e9 || 0;

/**
 * Rebuilds the snapshot from all of a user's logs. `coffees` must contain every logged coffee.
 *
 *   v = (rating - 3) / 2           d = max(0.25, 2^(-days before the latest brew / 90))
 *   t = 1, or 0.6 for custom       s = strength / 5      q = 1 / sqrt(logs of this coffee)
 *   weight += t*d*s*q              signal += t*d*s*q * v
 */
export function buildSnapshot(logs: DnaLog[], coffees: DnaCoffee[]): DnaSnapshot {
  const coffeeById = new Map(coffees.map((coffee) => [coffee.id, coffee]));
  // A fixed order makes floating-point sums repeatable.
  const ordered = [...logs].sort(
    (a, b) => a.brewedAt.getTime() - b.brewedAt.getTime() || (a.id < b.id ? -1 : 1),
  );
  const latest = ordered.at(-1)?.brewedAt.getTime() ?? 0;
  const logsPerCoffee = new Map<string, number>();
  for (const { coffeeId } of ordered) {
    logsPerCoffee.set(coffeeId, (logsPerCoffee.get(coffeeId) ?? 0) + 1);
  }

  const evidence = new Map<string, [number, number]>();
  const methodWeights = new Map<BrewMethod, number>();
  let totalWeight = 0;
  let instantWeight = 0;

  for (const log of ordered) {
    const coffee = coffeeById.get(log.coffeeId);
    if (!coffee) throw new Error(`Coffee '${log.coffeeId}' is missing from the DNA input`);

    const ageDays = (latest - log.brewedAt.getTime()) / DAY_MS;
    const recency = Math.max(MIN_RECENCY, 2 ** (-ageDays / HALF_LIFE_DAYS));
    // An unclassified coffee says nothing about whether someone prefers instant.
    if (coffee.format !== null) totalWeight += recency;
    if (coffee.format === CoffeeFormat.INSTANT) instantWeight += recency;
    methodWeights.set(log.brewMethod, (methodWeights.get(log.brewMethod) ?? 0) + recency);

    const value = (log.rating - 3) / 2;
    const trust = coffee.isCustom ? CUSTOM_COFFEE_TRUST : 1;
    const repeat = 1 / Math.sqrt(logsPerCoffee.get(coffee.id) ?? 1);
    for (const { id, strength } of coffee.attributes) {
      const weight = trust * recency * strengthShare(strength) * repeat;
      if (weight === 0) continue;
      const [signal, total] = evidence.get(id) ?? [0, 0];
      evidence.set(id, [signal + weight * value, total + weight]);
    }
  }

  // Ties go to the method that comes first in the BrewMethod enum.
  const favoriteMethod = Object.values(BrewMethod).reduce<BrewMethod | null>((best, method) => {
    const weight = round(methodWeights.get(method) ?? 0);
    return weight > (best ? round(methodWeights.get(best) ?? 0) : 0) ? method : best;
  }, null);

  return {
    evidence: Object.fromEntries(
      [...evidence].map(([id, [signal, weight]]) => [id, [round(signal), round(weight)]]),
    ),
    logCount: ordered.length,
    totalWeight: round(totalWeight),
    instantWeight: round(instantWeight),
    favoriteMethod,
  };
}

/** The assumed liking before evidence: onboarding answers first, otherwise the persona. */
export function priorOf(profile: TasteProfile, { id, name }: AttributeRef): number {
  if (profile.likedAttributeIds.includes(id)) return ONBOARDING_PRIOR;
  if (profile.dislikedAttributeIds.includes(id)) return -ONBOARDING_PRIOR;
  return PERSONA_BASELINES[profile.persona][name] ?? 0;
}

export const evidenceOf = ({ snapshot }: TasteProfile, id: string): [number, number] =>
  snapshot.evidence[id] ?? [0, 0];

/** How much the user likes an attribute, from -1 to +1: (2*prior + signal) / (2 + weight). */
export function affinityOf(profile: TasteProfile, attribute: AttributeRef): number {
  const [signal, weight] = evidenceOf(profile, attribute.id);
  return (PRIOR_WEIGHT * priorOf(profile, attribute) + signal) / (PRIOR_WEIGHT + weight);
}

/** Shows an affinity or match from -1..+1 as 0..100. */
export const toScore = (value: number): number => Math.round(50 + 50 * value);

export type DnaStage = 'BASELINE' | 'FORMING' | 'TAKING_SHAPE' | 'ESTABLISHED';

export function stageOf(logCount: number): DnaStage {
  if (logCount >= 15) return 'ESTABLISHED';
  if (logCount >= 5) return 'TAKING_SHAPE';
  return logCount >= 1 ? 'FORMING' : 'BASELINE';
}

export interface DnaAttribute extends AttributeRef {
  category: AttributeCategory;
  intensity: number | null;
}

/** Turns a profile into the eight dimensions shown to the user; null means "not known yet". */
export function describeDna(profile: TasteProfile, attributes: DnaAttribute[]) {
  const { snapshot } = profile;
  return {
    stage: stageOf(snapshot.logCount),
    persona: profile.persona,
    logCount: snapshot.logCount,
    onboardedAt: profile.onboardedAt,
    /** Their saved answers, so an edit form can start from them: a PUT replaces both lists. */
    likedAttributeIds: profile.likedAttributeIds,
    dislikedAttributeIds: profile.dislikedAttributeIds,
    dimensions: Object.values(AttributeCategory).map((category) => {
      const known = attributes
        .filter((attribute) => attribute.category === category)
        .map((attribute) => ({
          ...attribute,
          weight: evidenceOf(profile, attribute.id)[1],
          prior: priorOf(profile, attribute),
          affinity: affinityOf(profile, attribute),
        }))
        .filter(({ weight, prior }) => weight > 0 || prior !== 0);

      const confidence = known.reduce((sum, { weight }) => sum + PRIOR_WEIGHT + weight, 0);
      const liking = known.reduce(
        (sum, { weight, affinity }) => sum + (PRIOR_WEIGHT + weight) * affinity,
        0,
      );

      const liked = known
        .filter(({ affinity }) => affinity > 0)
        .sort((a, b) => b.affinity - a.affinity || a.name.localeCompare(b.name, 'en'));
      let intensitySum = 0;
      let affinitySum = 0;
      for (const { intensity, affinity } of liked) {
        if (intensity === null) continue;
        intensitySum += intensity * affinity;
        affinitySum += affinity;
      }

      return {
        category,
        /** How much they like this category's notes, 0-100. */
        liking: known.length > 0 ? toScore(liking / confidence) : null,
        /** Where their taste sits between low and high, 0-100. Only for scaled categories. */
        level: affinitySum > 0 ? Math.round((100 * intensitySum) / affinitySum) : null,
        topAttributes: liked
          .slice(0, 3)
          .map(({ id, name, affinity }) => ({ id, name, score: toScore(affinity) })),
      };
    }),
    habits: {
      /** Recency-weighted share of instant coffee, 0-1. */
      instantShare:
        snapshot.totalWeight > 0
          ? Math.round((100 * snapshot.instantWeight) / snapshot.totalWeight) / 100
          : null,
      favoriteMethod: snapshot.favoriteMethod,
    },
  };
}
