import { describe, it } from 'node:test';
import assert from 'node:assert';
import type { CoffeeFormat, ExperienceTier } from '@brewquest/db';
import { buildSnapshot } from '../dist/modules/coffee-dna/coffee-dna.engine.js';
import {
  instantPreference,
  REASON_CODES,
  recommend,
} from '../dist/modules/recommendations/recommendations.engine.js';

type Coffee = ReturnType<typeof coffee>;
const coffee = (
  name: string,
  strengths: Record<string, number>,
  extra: {
    format?: CoffeeFormat | null;
    roasterId?: string | null;
    farm?: string;
    altitude?: string;
  } = {},
) => ({
  id: name,
  name,
  format: 'WHOLE_BEAN' as CoffeeFormat | null,
  roasterId: null as string | null,
  farm: null as string | null,
  altitude: null as string | null,
  variety: null as string | null,
  attributes: Object.entries(strengths).map(([attribute, strength]) => ({
    id: attribute,
    name: attribute,
    category: 'FLAVOR',
    strength,
  })),
  ...extra,
});

function run(
  coffees: Coffee[],
  {
    persona = 'BEGINNER' as ExperienceTier,
    logs = [] as [name: string, rating: number][],
    liked = [] as string[],
    disliked = [] as string[],
    limit = 5,
  } = {},
) {
  const snapshot = buildSnapshot(
    logs.map(([coffeeId, rating], index) => ({
      id: String(index).padStart(4, '0'),
      coffeeId,
      rating,
      brewMethod: 'OTHER' as const,
      brewedAt: new Date(Date.UTC(2026, 0, 1)),
    })),
    coffees.map(({ id, format, attributes }) => ({ id, format, isCustom: false, attributes })),
  );
  const ratings = new Map<string, { average: number; logs: number }>();
  for (const [name] of logs) {
    const own = logs.filter(([other]) => other === name).map(([, rating]) => rating);
    ratings.set(name, { average: own.reduce((a, b) => a + b, 0) / own.length, logs: own.length });
  }
  const profile = {
    persona,
    snapshot,
    likedAttributeIds: liked,
    dislikedAttributeIds: disliked,
    onboardedAt: null,
  };
  return { ...recommend({ profile, coffees, ratings, limit }), profile };
}

const names = ({ picks }: { picks: { coffee: { name: string } }[] }) =>
  picks.map((pick) => pick.coffee.name);
const reasonFor = (reasons: { code: string; text: string }[], code: string) =>
  reasons.find((reason) => reason.code === code)?.text;

describe('recommend: ranking and selection', () => {
  it('ranks by match, breaking ties by name', () => {
    const result = run([
      coffee('B tie', { Chocolate: 4 }),
      coffee('A tie', { Chocolate: 4 }),
      coffee('Best', { Smooth: 5 }),
      coffee('Worst', { Chocolate: 1, Bold: 5 }),
    ]);
    assert.deepStrictEqual(names(result), ['Best', 'A tie', 'B tie']);
    assert.strictEqual(result.picks[0].matchScore, 70); // affinity 0.4
    assert.strictEqual(result.stretch?.coffee.name, 'Worst');
  });

  it('picks at most two coffees per roaster', () => {
    const same = [1, 2, 3, 4].map((n) =>
      coffee(`Same ${n}`, { Chocolate: 4 }, { roasterId: 'r-1' }),
    );
    const result = run([...same, coffee('Other', { Chocolate: 1, Bold: 2 }, { roasterId: 'r-2' })]);
    assert.deepStrictEqual(names(result), ['Same 1', 'Same 2', 'Other']);
  });

  it('never picks something they would probably dislike, even with room left', () => {
    const coffees = [coffee('Bold one', { Bold: 5 }), coffee('Smooth one', { Smooth: 5 })];
    const result = run(coffees, { disliked: ['Bold'] });
    assert.deepStrictEqual(names(result), ['Smooth one']);
    assert.strictEqual(result.stretch, null);
  });

  it('respects the limit and leaves out coffees without attributes', () => {
    const coffees = Array.from({ length: 12 }, (_, n) => coffee(`C${n}`, { Smooth: 5 }));
    coffees.push(coffee('Untagged', {}), coffee('Zero', { Smooth: 0 }));
    assert.strictEqual(run(coffees, { limit: 1 }).picks.length, 1);
    const all = names(run(coffees, { limit: 10 }));
    assert.strictEqual(new Set(all).size, 10);
    assert.ok(!all.includes('Untagged') && !all.includes('Zero'));
  });

  it('works with an empty catalog', () => {
    const { picks, stretch, basis } = run([]);
    assert.deepStrictEqual([picks, stretch, basis], [[], null, 'BASELINE']);
  });

  it('lets behaviour outweigh the persona label for instant coffee', () => {
    const instant = coffee('Instant', { Bold: 5 }, { format: 'INSTANT' });
    const logs = Array.from({ length: 20 }, (): [string, number] => ['Instant', 4]);
    assert.strictEqual(instantPreference(run([instant]).profile), 0.5);
    assert.strictEqual(instantPreference(run([instant], { logs }).profile), 0.9);
  });

  it('does not judge the format of an unclassified coffee', () => {
    const coffees = [
      coffee('Unclassified', { Smooth: 5 }, { format: null }),
      coffee('Beans', { Smooth: 5 }),
      coffee('Instant', { Smooth: 5 }, { format: 'INSTANT' }),
    ];
    const result = run(coffees, { persona: 'INSTANT_LOVER' });
    assert.deepStrictEqual(names(result), ['Instant', 'Unclassified', 'Beans']);
    assert.strictEqual(reasonFor(result.picks[1].reasons, 'FORMAT_FIT'), undefined);
  });
});

describe('recommend: revisits', () => {
  const coffees = [
    coffee('Loved', { Smooth: 5 }),
    coffee('Liked', { Smooth: 5 }),
    coffee('Disliked', { Smooth: 5 }),
    coffee('New', { Smooth: 5 }),
  ];

  it('adds coffees rated 4 or higher on average only when there is nothing else', () => {
    const logs: [string, number][] = [
      ['Loved', 5],
      ['Liked', 5],
      ['Liked', 3],
      ['Disliked', 2],
    ];
    const result = run(coffees, { logs });
    assert.deepStrictEqual(
      result.picks.map(({ coffee: { name }, isRevisit }) => [name, isRevisit]),
      [
        ['New', false],
        ['Loved', true],
        ['Liked', true],
      ],
    );
    assert.strictEqual(
      reasonFor(result.picks[1].reasons, 'TASTE_MATCH'),
      'You rated this coffee 5 stars.',
    );
    assert.strictEqual(
      reasonFor(result.picks[2].reasons, 'TASTE_MATCH'),
      'You rated this coffee 4 stars on average.',
    );
    assert.deepStrictEqual(names(run(coffees, { logs, limit: 1 })), ['New']);
  });
});

describe('recommend: stretch pick', () => {
  const top = ['A', 'B', 'C'].map((name) => coffee(name, { Smooth: 5 }));

  it('introduces something new and shares a note they like', () => {
    const result = run([
      ...top,
      coffee('Nothing in common', { Bold: 5 }),
      coffee('Nothing new', { Smooth: 1 }),
      coffee('Bridge', { Smooth: 3, Bold: 4, Berry: 5 }),
    ]);
    assert.strictEqual(result.stretch?.coffee.name, 'Bridge');
    assert.deepStrictEqual(result.stretch?.newAttributes, ['Berry', 'Bold']);
    assert.ok(!names(result).includes('Bridge'));
    assert.match(result.stretch?.reasons.at(-1)?.text ?? '', /introduces Berry and Bold\.$/);
  });

  it('accepts a slightly weaker match only if nothing better qualifies', () => {
    const weak = coffee('Weak', { Smooth: 1, Nutty: 1, Bold: 1 });
    const poor = coffee('Poor', { Smooth: 1, Nutty: 1, Bold: 5 });
    const disliked = ['Bold'];
    assert.strictEqual(run([...top, weak], { disliked }).stretch?.coffee.name, 'Weak');
    assert.strictEqual(run([...top, poor], { disliked }).stretch, null); // below -0.25
  });

  it('does not present a disliked note as new', () => {
    const result = run([...top, coffee('Mixed', { Smooth: 5, Bold: 1, Berry: 1 })], {
      disliked: ['Bold'],
    });
    assert.deepStrictEqual(result.stretch?.newAttributes, ['Berry']);
  });
});

describe('recommend: reasons', () => {
  it('names a coffee they rated highly, then liked notes beyond it', () => {
    const coffees = [
      coffee('Ratnagiri', { Floral: 4, Berry: 5 }),
      coffee('Walnut', { Nutty: 5 }),
      coffee('Candidate', { Floral: 5, Nutty: 2 }),
    ];
    const logs: [string, number][] = [
      ['Ratnagiri', 5],
      ['Walnut', 5],
    ];
    const [{ reasons }] = run(coffees, { logs }).picks;
    assert.deepStrictEqual(reasons.slice(0, 2), [
      { code: 'SIMILAR_TO', text: 'Shares Floral with Ratnagiri, which you rated 5 stars.' },
      { code: 'TASTE_MATCH', text: 'You rate coffees with Nutty highly.' },
    ]);
  });

  it('gives only reasons that raised the score', () => {
    const candidate = coffee(
      'Candidate',
      { Approachable: 5, Berry: 4, Bold: 3 },
      { farm: 'Halo Beriti', altitude: '2050m' },
    );
    const codes = (persona: ExperienceTier) =>
      run([candidate], { persona }).picks[0].reasons.map(({ code }) => code);
    assert.deepStrictEqual(codes('BEGINNER'), ['EASY_START', 'PERSONA_BASELINE']);
    assert.deepStrictEqual(codes('INSTANT_LOVER'), ['EASY_START', 'PERSONA_BASELINE']);
    assert.deepStrictEqual(codes('EXPLORER'), ['NEW_NOTE', 'PERSONA_BASELINE']);
    assert.deepStrictEqual(codes('ENTHUSIAST'), ['FORMAT_FIT', 'PROVENANCE', 'NEW_NOTE']);
  });

  it('explains format by habit when it is one, and by persona otherwise', () => {
    const coffees = [
      coffee('Instant A', { Bold: 5 }, { format: 'INSTANT' }),
      coffee('Instant B', { Smooth: 5 }, { format: 'INSTANT' }),
    ];
    const text = (options: object) =>
      reasonFor(run(coffees, options).picks[0].reasons, 'FORMAT_FIT') ?? '';
    assert.match(text({ persona: 'INSTANT_LOVER' }), /suits instant coffee lovers/);
    assert.match(text({ logs: [['Instant A', 3]] }), /like most of what you have been drinking/);
  });

  it('mentions onboarding answers', () => {
    const { basis, picks } = run([coffee('Berry one', { Berry: 5 })], { liked: ['Berry'] });
    assert.strictEqual(basis, 'PERSONALIZED');
    assert.strictEqual(reasonFor(picks[0].reasons, 'ONBOARDING'), 'You told us you like Berry.');
  });

  it('gives every item one to three reasons in priority order', () => {
    const coffees = Array.from({ length: 30 }, (_, n) =>
      coffee(
        `C${n}`,
        Object.fromEntries(
          ['Smooth', 'Berry', 'Bold', 'Approachable', 'Nutty', 'Bright', 'Jasmine']
            .filter((_, i) => (n + 1) & (1 << (i % 5)) || (n * 7 + i) % 6 === 0)
            .map((name, i) => [name, ((n + i) % 5) + 1]),
        ),
        { format: n % 3 ? 'INSTANT' : 'GROUND', roasterId: `r-${n % 7}`, farm: 'Farm' },
      ),
    );
    for (const persona of ['BEGINNER', 'INSTANT_LOVER', 'EXPLORER', 'ENTHUSIAST'] as const) {
      for (const logs of [[], coffees.slice(0, 12).map(({ name }, n) => [name, (n % 5) + 1])]) {
        const { picks, stretch } = run(coffees, {
          persona,
          logs: logs as [string, number][],
          liked: ['Berry'],
          disliked: ['Bold'],
          limit: 10,
        });
        assert.ok(picks.length > 0);
        for (const { reasons } of [...picks, ...(stretch ? [stretch] : [])]) {
          assert.ok(reasons.length >= 1 && reasons.length <= 3);
          const order = reasons.map(({ code }) => REASON_CODES.indexOf(code));
          assert.deepStrictEqual(
            order,
            [...order].sort((a, b) => a - b),
          );
        }
      }
    }
  });
});
