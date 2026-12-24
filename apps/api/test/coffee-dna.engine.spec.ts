import { describe, it } from 'node:test';
import assert from 'node:assert';
import type { BrewMethod, CoffeeFormat, ExperienceTier } from '@brewquest/db';
import {
  affinityOf,
  buildSnapshot,
  describeDna,
  PERSONA_BASELINES,
  priorOf,
  stageOf,
  strengthShare,
  toScore,
} from '../dist/modules/coffee-dna/coffee-dna.engine.js';

const LATEST = Date.UTC(2026, 5, 1);
const DAY = 24 * 60 * 60 * 1000;
let nextId = 0;
const log = (
  coffeeId: string,
  rating: number,
  daysAgo = 0,
  brewMethod: BrewMethod = 'INSTANT',
) => ({
  id: String(nextId++).padStart(5, '0'),
  coffeeId,
  rating,
  brewMethod,
  brewedAt: new Date(LATEST - daysAgo * DAY),
});
const coffee = (
  id: string,
  strengths: Record<string, number | null>,
  { format = 'WHOLE_BEAN' as CoffeeFormat | null, isCustom = false } = {},
) => ({
  id,
  format,
  isCustom,
  attributes: Object.entries(strengths).map(([name, strength]) => ({ id: name, strength })),
});
/** Attribute IDs equal names here, to keep the examples readable. */
const attribute = (name: string) => ({ id: name, name });
const profile = (
  persona: ExperienceTier,
  snapshot = buildSnapshot([], []),
  { liked = [] as string[], disliked = [] as string[] } = {},
) => ({
  persona,
  snapshot,
  likedAttributeIds: liked,
  dislikedAttributeIds: disliked,
  onboardedAt: null,
});

const attikan = coffee('attikan', { Chocolate: 4.5, Nutty: 4, Smooth: 4.2, Balanced: 4 });

describe('buildSnapshot', () => {
  it('matches the approved worked example', () => {
    const beginner = profile('BEGINNER', buildSnapshot([log('attikan', 5)], [attikan]));
    const chocolate = affinityOf(beginner, attribute('Chocolate'));
    assert.strictEqual(chocolate.toFixed(3), '0.517');
    assert.strictEqual(toScore(chocolate), 76);
    assert.strictEqual(toScore(affinityOf(beginner, attribute('Nutty'))), 64);
  });

  it('maps ratings to -1..+1, with 3 stars as neutral evidence', () => {
    for (const [rating, signal] of [
      [1, -1],
      [2, -0.5],
      [3, 0],
      [4, 0.5],
      [5, 1],
    ]) {
      const { evidence } = buildSnapshot([log('a', rating)], [coffee('a', { Berry: 5 })]);
      assert.deepStrictEqual(evidence, { Berry: [signal, 1] });
    }
  });

  it('halves weight every 90 days before the latest brew, down to a quarter', () => {
    const coffees = ['new', 'half', 'quarter', 'old'].map((id) => coffee(id, { [id]: 5 }));
    const logs = [log('new', 5), log('half', 5, 90), log('quarter', 5, 180), log('old', 5, 2000)];
    const { evidence, totalWeight } = buildSnapshot(logs, coffees);
    assert.deepStrictEqual(evidence, {
      new: [1, 1],
      half: [0.5, 0.5],
      quarter: [0.25, 0.25],
      old: [0.25, 0.25],
    });
    assert.strictEqual(totalWeight, 2);
    // Relative to the latest brew, not to today: moving everything in time changes nothing.
    const earlier = logs.map((entry) => ({
      ...entry,
      brewedAt: new Date(entry.brewedAt.getTime() - 5000 * DAY),
    }));
    assert.deepStrictEqual(buildSnapshot(earlier, coffees).evidence, evidence);
  });

  it('dampens repeats: 20 cups count about 4.5 times as much as one', () => {
    const logs = Array.from({ length: 20 }, () => log('a', 5));
    const { evidence } = buildSnapshot(logs, [coffee('a', { Berry: 5 })]);
    assert.strictEqual(evidence.Berry[1].toFixed(2), Math.sqrt(20).toFixed(2));
  });

  it('trusts custom coffees less, but counts them fully for habits', () => {
    const custom = coffee('c', { Berry: 5 }, { format: 'INSTANT', isCustom: true });
    const snapshot = buildSnapshot([log('c', 5)], [custom]);
    assert.deepStrictEqual(snapshot.evidence, { Berry: [0.6, 0.6] });
    assert.deepStrictEqual([snapshot.totalWeight, snapshot.instantWeight], [1, 1]);

    const untagged = buildSnapshot([log('c', 5)], [{ ...custom, attributes: [] }]);
    assert.deepStrictEqual(untagged.evidence, {});
    assert.strictEqual(untagged.instantWeight, 1);
    assert.strictEqual(untagged.favoriteMethod, 'INSTANT');
  });

  it('treats a missing strength as 3 and clamps odd values', () => {
    assert.deepStrictEqual([null, -1, 0, 2.5, 5, 9].map(strengthShare), [0.6, 0, 0, 0.5, 1, 1]);
    const { evidence } = buildSnapshot([log('a', 5)], [coffee('a', { Berry: null, Nutty: 0 })]);
    assert.deepStrictEqual(evidence, { Berry: [0.6, 0.6] });
  });

  it('ignores coffees without a format when measuring the instant share', () => {
    const coffees = [
      coffee('i', {}, { format: 'INSTANT' }),
      coffee('b', {}),
      coffee('u', {}, { format: null }),
    ];
    const snapshot = buildSnapshot([log('i', 3), log('b', 3), log('u', 3)], coffees);
    assert.deepStrictEqual(
      [snapshot.logCount, snapshot.totalWeight, snapshot.instantWeight],
      [3, 2, 1],
    );
  });

  it('picks the favourite method by recency-weighted use, with a fixed tie-break', () => {
    const favorite = (...logs: ReturnType<typeof log>[]) =>
      buildSnapshot(logs, [attikan]).favoriteMethod;
    assert.strictEqual(favorite(), null);
    const recent = log('attikan', 3, 0, 'MOKA_POT');
    const old = [500, 501, 502].map((days) => log('attikan', 3, days, 'ESPRESSO'));
    assert.strictEqual(favorite(recent, ...old), 'MOKA_POT');
    const tie = [log('attikan', 3, 0, 'OTHER'), log('attikan', 3, 0, 'ESPRESSO')];
    assert.strictEqual(favorite(...tie), 'ESPRESSO');
  });

  it('gives an identical result whatever order the rows arrive in', () => {
    const coffees = [attikan, coffee('b', { Chocolate: 3.3, Smooth: 1.7 })];
    const logs = Array.from({ length: 40 }, (_, i) =>
      log(i % 3 ? 'attikan' : 'b', (i % 5) + 1, i * 1.37),
    );
    const expected = buildSnapshot(logs, coffees);
    assert.deepStrictEqual(buildSnapshot([...logs].reverse(), [...coffees].reverse()), expected);
  });

  it('returns an empty snapshot without logs', () => {
    assert.deepStrictEqual(buildSnapshot([], []), {
      evidence: {},
      logCount: 0,
      totalWeight: 0,
      instantWeight: 0,
      favoriteMethod: null,
    });
  });
});

describe('priors', () => {
  it('uses onboarding answers before the persona baseline', () => {
    const answered = profile('BEGINNER', undefined, { liked: ['Berry'], disliked: ['Smooth'] });
    const priors = ['Berry', 'Smooth', 'Chocolate', 'Bold'].map((name) =>
      priorOf(answered, attribute(name)),
    );
    assert.deepStrictEqual(priors, [0.6, -0.6, 0.3, 0]);
  });

  it('is outweighed by evidence', () => {
    const berry = coffee('b', { Berry: 5 });
    const logs = Array.from({ length: 9 }, () => log('b', 1));
    const fan = profile('EXPLORER', buildSnapshot(logs, [berry]), { liked: ['Berry'] });
    assert.ok(affinityOf(fan, attribute('Berry')) < 0);
  });

  it('has the approved baselines', () => {
    const at = (persona: ExperienceTier, value: number) =>
      Object.keys(PERSONA_BASELINES[persona]).filter(
        (name) => PERSONA_BASELINES[persona][name] === value,
      );
    assert.deepStrictEqual(at('BEGINNER', 0.4), ['Approachable', 'Smooth']);
    assert.deepStrictEqual(at('BEGINNER', 0.3), ['Balanced', 'Mellow', 'Chocolate', 'Caramel']);
    assert.deepStrictEqual(at('INSTANT_LOVER', 0.4), ['Everyday Classic', 'Approachable']);
    assert.deepStrictEqual(at('INSTANT_LOVER', 0.3), [
      'Creamy',
      'Smooth',
      'Caramel',
      'Sweet Cocoa',
    ]);
    assert.deepStrictEqual(at('EXPLORER', 0.3), [
      'Berry',
      'Citrus',
      'Floral',
      'Spiced',
      'Honeyed',
      'Bright',
    ]);
    assert.deepStrictEqual(at('ENTHUSIAST', 0.3), [
      'Jasmine',
      'Bright',
      'Silky',
      'Clean Finish',
      'Lingering',
      'Berry',
    ]);
  });
});

describe('describeDna', () => {
  const attributes = [
    { ...attribute('Chocolate'), category: 'FLAVOR' as const, intensity: null },
    { ...attribute('Caramel'), category: 'FLAVOR' as const, intensity: null },
    { ...attribute('Nutty'), category: 'FLAVOR' as const, intensity: null },
    { ...attribute('Berry'), category: 'FLAVOR' as const, intensity: null },
    { ...attribute('Mellow'), category: 'ACIDITY' as const, intensity: 0.2 },
    { ...attribute('Bright'), category: 'ACIDITY' as const, intensity: 0.9 },
  ];
  const dimension = (view: ReturnType<typeof describeDna>, category: string) =>
    view.dimensions.find((entry) => entry.category === category);

  it('always returns eight dimensions, with null where nothing is known', () => {
    const view = describeDna(profile('BEGINNER'), attributes);
    assert.strictEqual(view.dimensions.length, 8);
    assert.deepStrictEqual(dimension(view, 'AROMA'), {
      category: 'AROMA',
      liking: null,
      level: null,
      topAttributes: [],
    });
    assert.deepStrictEqual(view.habits, { instantShare: null, favoriteMethod: null });
    assert.strictEqual(view.stage, 'BASELINE');
  });

  it('computes liking over all known attributes and lists the top three', () => {
    const view = describeDna(
      profile('BEGINNER', buildSnapshot([log('attikan', 5)], [attikan])),
      attributes,
    );
    // Chocolate (0.6 + 0.9), Caramel (0.6), Nutty (0.8) over (2.9 + 2 + 2.8).
    assert.deepStrictEqual(dimension(view, 'FLAVOR'), {
      category: 'FLAVOR',
      liking: Math.round(50 + (50 * 2.9) / 7.7),
      level: null,
      topAttributes: [
        { id: 'Chocolate', name: 'Chocolate', score: 76 },
        { id: 'Caramel', name: 'Caramel', score: 65 },
        { id: 'Nutty', name: 'Nutty', score: 64 },
      ],
    });
  });

  it('shows a Mellow drinker as liking low acidity, not high', () => {
    const mellow = coffee('m', { Mellow: 5 });
    const bright = coffee('b', { Bright: 5 });
    const snapshot = buildSnapshot([log('m', 5), log('b', 1)], [mellow, bright]);
    const acidity = dimension(describeDna(profile('BEGINNER', snapshot), attributes), 'ACIDITY');
    assert.strictEqual(acidity?.level, 20);
    assert.deepStrictEqual(
      acidity?.topAttributes.map(({ name }) => name),
      ['Mellow'],
    );
  });

  it('has no level when they dislike everything known in a category', () => {
    const disliked = profile('ENTHUSIAST', undefined, { disliked: ['Bright'] });
    const acidity = dimension(describeDna(disliked, attributes), 'ACIDITY');
    assert.deepStrictEqual(acidity, {
      category: 'ACIDITY',
      liking: 20,
      level: null,
      topAttributes: [],
    });
  });

  it('returns the saved likes and dislikes, or empty lists', () => {
    const answered = profile('EXPLORER', undefined, {
      liked: ['Berry', 'Chocolate'],
      disliked: ['Bright'],
    });
    const view = describeDna(answered, attributes);
    assert.deepStrictEqual(view.likedAttributeIds, ['Berry', 'Chocolate']);
    assert.deepStrictEqual(view.dislikedAttributeIds, ['Bright']);

    const unanswered = describeDna(profile('BEGINNER'), attributes);
    assert.deepStrictEqual(unanswered.likedAttributeIds, []);
    assert.deepStrictEqual(unanswered.dislikedAttributeIds, []);
  });

  it('follows the approved stages', () => {
    assert.deepStrictEqual([0, 1, 4, 5, 14, 15].map(stageOf), [
      'BASELINE',
      'FORMING',
      'FORMING',
      'TAKING_SHAPE',
      'TAKING_SHAPE',
      'ESTABLISHED',
    ]);
  });
});
