import { CoffeeFormat, ExperienceTier } from '@brewquest/db';
import {
  affinityOf,
  evidenceOf,
  priorOf,
  strengthShare,
  toScore,
  type TasteProfile,
} from '../coffee-dna/coffee-dna.engine';

/** Recommendation ranking and reasons: pure functions, no database access and no clock. */

interface PersonaWeights {
  /** Assumed share of instant coffee before there are logs. */
  instantBase: number;
  ease: number;
  novelty: number;
  provenance: number;
  /** Stretch pick: 0 looks only at match, 1 only at novelty. */
  stretch: number;
}

/** Personas change the weights only. None of them removes a coffee from the pool. */
const PERSONA_WEIGHTS: Record<ExperienceTier, PersonaWeights> = {
  BEGINNER: { instantBase: 0.5, ease: 0.15, novelty: 0, provenance: 0, stretch: 0.15 },
  INSTANT_LOVER: { instantBase: 0.9, ease: 0.1, novelty: 0, provenance: 0, stretch: 0.15 },
  EXPLORER: { instantBase: 0.5, ease: 0, novelty: 0.2, provenance: 0, stretch: 0.7 },
  ENTHUSIAST: { instantBase: 0.35, ease: 0, novelty: 0.1, provenance: 0.1, stretch: 0.5 },
};

const PERSONA_LABELS: Record<ExperienceTier, string> = {
  BEGINNER: 'beginners',
  INSTANT_LOVER: 'instant coffee lovers',
  EXPLORER: 'explorers',
  ENTHUSIAST: 'enthusiasts',
};

/** How many logs the persona's assumed instant share is worth. */
const INSTANT_BASE_WEIGHT = 5;
const FORMAT_WEIGHT = 0.2;
const OTHER_FORMAT_BONUS = 0.1;
const TOP_PICKS = 3;
const MAX_PER_ROASTER = 2;
const MIN_STRETCH_MATCH = -0.25;
const LIKED_RATING = 4;
const MAX_REASONS = 3;
const MAX_NAMES = 2;
const EASY_ATTRIBUTES = ['Approachable', 'Everyday Classic'];

/** Codes in the order in which reasons are shown. */
export const REASON_CODES = [
  'SIMILAR_TO',
  'TASTE_MATCH',
  'ONBOARDING',
  'FORMAT_FIT',
  'EASY_START',
  'PROVENANCE',
  'NEW_NOTE',
  'PERSONA_BASELINE',
] as const;

export interface Reason {
  code: (typeof REASON_CODES)[number];
  text: string;
}

export interface RecommendableCoffee {
  id: string;
  name: string;
  format: CoffeeFormat | null;
  roasterId: string | null;
  farm: string | null;
  altitude: string | null;
  variety: string | null;
  attributes: { id: string; name: string; category: string; strength: number | null }[];
}

export interface CoffeeRating {
  average: number;
  logs: number;
}

export interface RecommendationInput<C extends RecommendableCoffee> {
  profile: TasteProfile;
  /** Public catalog coffees only. */
  coffees: C[];
  /** The user's ratings, by coffee ID. Every logged coffee must be present. */
  ratings: Map<string, CoffeeRating>;
  limit: number;
}

interface ScoredAttribute {
  id: string;
  name: string;
  category: string;
  share: number;
  affinity: number;
  signal: number;
  prior: number;
  isNew: boolean;
}

interface Scored<C> {
  coffee: C;
  attributes: ScoredAttribute[];
  match: number;
  novelty: number;
  ease: number;
  provenance: number;
  formatFit: number | null;
  score: number;
  stretchScore: number;
}

export function recommend<C extends RecommendableCoffee>(input: RecommendationInput<C>) {
  const { profile, coffees, ratings, limit } = input;
  const { snapshot } = profile;
  const scored = coffees
    .filter(({ attributes }) => attributes.some(({ strength }) => strengthShare(strength) > 0))
    .map((coffee) => scoreCoffee(profile, coffee))
    .sort((a, b) => b.score - a.score || byName(a, b));
  const untried = scored.filter(({ coffee }) => !ratings.has(coffee.id));
  const loved = scored
    .filter(({ coffee }) => (ratings.get(coffee.id)?.average ?? 0) >= LIKED_RATING)
    .sort((a, b) => averageOf(ratings, b) - averageOf(ratings, a)); // stable: score breaks ties

  const picks: { item: Scored<C>; isRevisit: boolean; reasons: Reason[] }[] = [];
  const perRoaster = new Map<string, number>();
  const fill = (pool: Scored<C>[], size: number, isRevisit: boolean) => {
    for (const item of pool) {
      if (picks.length >= size) return;
      const { roasterId } = item.coffee;
      const fromRoaster = (roasterId && perRoaster.get(roasterId)) || 0;
      if (item.match < 0 || fromRoaster >= MAX_PER_ROASTER) continue;
      if (picks.some((pick) => pick.item === item)) continue;
      const reasons = pickReasons(profile, item, loved, ratings, isRevisit);
      // Nothing speaks for the coffee, e.g. it only has notes they rated as neutral.
      if (reasons.length === 0) continue;
      picks.push({ item, isRevisit, reasons });
      if (roasterId) perRoaster.set(roasterId, fromRoaster + 1);
    }
  };

  // The stretch pick is chosen before the list is filled up, so it gets a real choice.
  fill(untried, Math.min(TOP_PICKS, limit), false);
  const stretch = chooseStretch(untried.filter((item) => !picks.some((p) => p.item === item)));
  fill(
    untried.filter((item) => item !== stretch),
    limit,
    false,
  );
  fill(loved, limit, true);

  const isPersonalized =
    snapshot.logCount > 0 ||
    profile.likedAttributeIds.length > 0 ||
    profile.dislikedAttributeIds.length > 0;
  return {
    basis: isPersonalized ? ('PERSONALIZED' as const) : ('BASELINE' as const),
    persona: profile.persona,
    picks: picks.map(({ item, isRevisit, reasons }) => ({
      coffee: item.coffee,
      matchScore: toScore(item.match),
      isRevisit,
      reasons,
    })),
    stretch: stretch
      ? {
          coffee: stretch.coffee,
          matchScore: toScore(stretch.match),
          newAttributes: newAttributesOf(stretch).map(({ name }) => name),
          reasons: stretchReasons(profile, stretch, loved, ratings),
        }
      : null,
  };
}

/** Expected share of instant coffee: the persona's assumption, outweighed by what they log. */
export function instantPreference({ persona, snapshot }: TasteProfile): number {
  return (
    (INSTANT_BASE_WEIGHT * PERSONA_WEIGHTS[persona].instantBase + snapshot.instantWeight) /
    (INSTANT_BASE_WEIGHT + snapshot.totalWeight)
  );
}

function scoreCoffee<C extends RecommendableCoffee>(profile: TasteProfile, coffee: C): Scored<C> {
  const weights = PERSONA_WEIGHTS[profile.persona];
  const attributes = coffee.attributes
    .map(({ id, name, category, strength }): ScoredAttribute => {
      const [signal, weight] = evidenceOf(profile, id);
      const prior = priorOf(profile, { id, name });
      return {
        id,
        name,
        category,
        share: strengthShare(strength),
        affinity: affinityOf(profile, { id, name }),
        signal,
        prior,
        // Notes they said they dislike are not something new to discover.
        isNew: weight === 0 && prior === 0,
      };
    })
    .filter(({ share }) => share > 0)
    .sort((a, b) => b.share - a.share || a.name.localeCompare(b.name, 'en'));

  const total = attributes.reduce((sum, { share }) => sum + share, 0);
  const match = attributes.reduce((sum, { share, affinity }) => sum + share * affinity, 0) / total;
  const novelty =
    attributes.reduce((sum, { share, isNew }) => sum + (isNew ? share : 0), 0) / total;
  const ease = Math.max(
    0,
    ...attributes.filter(({ name }) => EASY_ATTRIBUTES.includes(name)).map(({ share }) => share),
  );
  const provenance = provenanceOf(coffee).length / 3;

  const instant = instantPreference(profile);
  const isInstant = coffee.format === CoffeeFormat.INSTANT;
  const formatFit = coffee.format === null ? null : isInstant ? instant : 1 - instant;
  // At exactly 50/50 brewed coffee counts as the other format, so that a new user sees some.
  const isOtherFormat = coffee.format !== null && (isInstant ? instant < 0.5 : instant >= 0.5);

  return {
    coffee,
    attributes,
    match,
    novelty,
    ease,
    provenance,
    formatFit,
    score:
      match +
      (formatFit === null ? 0 : FORMAT_WEIGHT * (2 * formatFit - 1)) +
      weights.ease * ease +
      weights.novelty * novelty +
      weights.provenance * provenance,
    stretchScore:
      (1 - weights.stretch) * match +
      weights.stretch * novelty +
      (isOtherFormat ? OTHER_FORMAT_BONUS : 0),
  };
}

/** One coffee that introduces something new while sharing a note they like. */
function chooseStretch<C extends RecommendableCoffee>(pool: Scored<C>[]): Scored<C> | null {
  const candidates = pool
    .filter(({ novelty, attributes }) => novelty > 0 && attributes.some((a) => a.affinity > 0))
    .sort((a, b) => b.stretchScore - a.stretchScore || byName(a, b));
  return (
    candidates.find(({ match }) => match >= 0) ??
    candidates.find(({ match }) => match >= MIN_STRETCH_MATCH) ??
    null
  );
}

function pickReasons<C extends RecommendableCoffee>(
  profile: TasteProfile,
  item: Scored<C>,
  loved: Scored<C>[],
  ratings: Map<string, CoffeeRating>,
  isRevisit: boolean,
): Reason[] {
  const weights = PERSONA_WEIGHTS[profile.persona];
  const own = ratings.get(item.coffee.id);
  const reasons: (Reason | null)[] = [
    ...(isRevisit && own
      ? [{ code: 'TASTE_MATCH' as const, text: `You rated this coffee ${formatRating(own)}.` }]
      : tasteReasons(item, loved, ratings)),
    onboardingReason(profile, item),
    formatReason(profile, item),
    weights.ease > 0 ? easeReason(item) : null,
    weights.provenance > 0 && item.provenance > 0
      ? { code: 'PROVENANCE', text: `Traceable: ${provenanceOf(item.coffee).join(', ')}.` }
      : null,
    weights.novelty > 0 ? newNoteReason(item) : null,
    baselineReason(profile, item),
  ];
  const found = reasons.filter((reason) => reason !== null);
  // A coffee without likes or dislikes can still fill the list; then novelty is all there is.
  const fallback = found.length === 0 ? newNoteReason(item) : null;
  return fallback ? [fallback] : found.slice(0, MAX_REASONS);
}

/** Only what chooses the stretch pick, and always what is new about it. */
function stretchReasons<C extends RecommendableCoffee>(
  profile: TasteProfile,
  item: Scored<C>,
  loved: Scored<C>[],
  ratings: Map<string, CoffeeRating>,
): Reason[] {
  const [liked] = byContribution(item.attributes.filter(({ affinity }) => affinity > 0));
  const isTheirOwnTaste = liked.signal > 0 || profile.likedAttributeIds.includes(liked.id);
  const isNote = liked.category === 'FLAVOR' || liked.category === 'AROMA';
  const familiar = isTheirOwnTaste
    ? `Has the ${liked.name} ${isNote ? 'notes' : 'character'} you like`
    : isNote
      ? `Has ${liked.name} notes that suit ${PERSONA_LABELS[profile.persona]}`
      : `Has the ${liked.name} character that suits ${PERSONA_LABELS[profile.persona]}`;
  const newNote: Reason = {
    code: 'NEW_NOTE',
    text: `${familiar}, and introduces ${joinNames(newAttributesOf(item))}.`,
  };
  const others = [...tasteReasons(item, loved, ratings), onboardingReason(profile, item)].filter(
    (reason) => reason !== null,
  );
  return [...others.slice(0, MAX_REASONS - 1), newNote];
}

/** SIMILAR_TO names a coffee they rated highly; TASTE_MATCH covers liked notes beyond it. */
function tasteReasons<C extends RecommendableCoffee>(
  item: Scored<C>,
  loved: Scored<C>[],
  ratings: Map<string, CoffeeRating>,
): Reason[] {
  const proven = byContribution(
    item.attributes.filter(({ affinity, signal }) => affinity > 0 && signal > 0),
  );
  let similar: { coffee: C; shared: ScoredAttribute[]; overlap: number } | null = null;
  for (const { coffee } of loved) {
    if (coffee.id === item.coffee.id) continue;
    const shared = proven.filter(({ id }) => coffee.attributes.some((other) => other.id === id));
    const overlap = shared.reduce((sum, { share, affinity }) => sum + share * affinity, 0);
    if (overlap > (similar?.overlap ?? 0)) similar = { coffee, shared, overlap };
  }

  const reasons: Reason[] = [];
  const rating = similar && ratings.get(similar.coffee.id);
  if (similar && rating) {
    reasons.push({
      code: 'SIMILAR_TO',
      text: `Shares ${joinNames(similar.shared)} with ${similar.coffee.name}, which you rated ${formatRating(rating)}.`,
    });
  }
  const others = proven.filter((attribute) => !similar?.shared.includes(attribute));
  if (others.length > 0) {
    reasons.push({
      code: 'TASTE_MATCH',
      text: `You rate coffees with ${joinNames(others)} highly.`,
    });
  }
  return reasons;
}

function onboardingReason<C>(profile: TasteProfile, item: Scored<C>): Reason | null {
  const liked = byContribution(
    item.attributes.filter(
      ({ id, affinity }) => affinity > 0 && profile.likedAttributeIds.includes(id),
    ),
  );
  return liked.length > 0
    ? { code: 'ONBOARDING', text: `You told us you like ${joinNames(liked)}.` }
    : null;
}

function formatReason<C extends RecommendableCoffee>(
  { persona, snapshot }: TasteProfile,
  { coffee, formatFit }: Scored<C>,
): Reason | null {
  if (formatFit === null || formatFit <= 0.5) return null;
  const isInstant = coffee.format === CoffeeFormat.INSTANT;
  const matching = isInstant
    ? snapshot.instantWeight
    : snapshot.totalWeight - snapshot.instantWeight;
  const isHabit = matching > snapshot.totalWeight / 2;
  const format = isInstant ? 'Instant coffee' : 'Brewed coffee rather than instant';
  return {
    code: 'FORMAT_FIT',
    text: isHabit
      ? `${format}, like most of what you have been drinking.`
      : `${format}, which suits ${PERSONA_LABELS[persona]}.`,
  };
}

function easeReason<C>({ attributes }: Scored<C>): Reason | null {
  const easy = attributes.find(({ name }) => EASY_ATTRIBUTES.includes(name));
  return easy ? { code: 'EASY_START', text: `${easy.name}: an easy cup to enjoy.` } : null;
}

function newNoteReason<C>(item: Scored<C>): Reason | null {
  const names = newAttributesOf(item);
  return names.length > 0
    ? { code: 'NEW_NOTE', text: `Introduces ${joinNames(names)}, which you have not logged yet.` }
    : null;
}

function baselineReason<C>(profile: TasteProfile, item: Scored<C>): Reason | null {
  const typical = byContribution(
    item.attributes.filter(
      ({ id, affinity, prior }) =>
        affinity > 0 && prior > 0 && !profile.likedAttributeIds.includes(id),
    ),
  );
  return typical.length > 0
    ? {
        code: 'PERSONA_BASELINE',
        text: `${joinNames(typical)}: a good fit for ${PERSONA_LABELS[profile.persona]}.`,
      }
    : null;
}

const newAttributesOf = <C>({ attributes }: Scored<C>) => attributes.filter(({ isNew }) => isNew);

const byContribution = (attributes: ScoredAttribute[]) =>
  [...attributes].sort(
    (a, b) => b.share * b.affinity - a.share * a.affinity || a.name.localeCompare(b.name, 'en'),
  );

const byName = <C extends RecommendableCoffee>(a: Scored<C>, b: Scored<C>) =>
  a.coffee.name.localeCompare(b.coffee.name, 'en') || (a.coffee.id < b.coffee.id ? -1 : 1);

const averageOf = <C extends RecommendableCoffee>(
  ratings: Map<string, CoffeeRating>,
  { coffee }: Scored<C>,
) => ratings.get(coffee.id)?.average ?? 0;

const provenanceOf = ({ farm, altitude, variety }: RecommendableCoffee) =>
  [farm, altitude, variety].filter((value): value is string => Boolean(value?.trim()));

const joinNames = (attributes: { name: string }[]) =>
  attributes
    .slice(0, MAX_NAMES)
    .map(({ name }) => name)
    .join(' and ');

function formatRating({ average, logs }: CoffeeRating): string {
  const stars = `${Math.round(average * 10) / 10} stars`;
  return logs > 1 ? `${stars} on average` : stars;
}
