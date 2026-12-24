import { assertLocalDatabase, startApp } from './support.ts';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert';
import { randomUUID } from 'node:crypto';
import { type ExperienceTier, prisma } from '@brewquest/db';
import {
  buildSnapshot,
  ENGINE_VERSION,
  PERSONA_BASELINES,
} from '../../dist/modules/coffee-dna/coffee-dna.engine.js';
import {
  coffeeWithAttributesSelect,
  toCoffeeWithAttributes,
} from '../../dist/modules/coffees/coffee-queries.js';
import { recommend } from '../../dist/modules/recommendations/recommendations.engine.js';

assertLocalDatabase();

type Actor = { id: string; cookie: string };
interface DnaBody {
  stage: string;
  persona: string;
  logCount: number;
  onboardedAt: string | null;
  likedAttributeIds: string[];
  dislikedAttributeIds: string[];
  dimensions: {
    category: string;
    liking: number | null;
    level: number | null;
    topAttributes: { id: string; name: string; score: number }[];
  }[];
  habits: { instantShare: number | null; favoriteMethod: string | null };
}
interface Item {
  coffee: { id: string; name: string; source: string; format: string };
  matchScore: number;
  reasons: { code: string; text: string }[];
}
interface RecommendationsBody {
  basis: string;
  persona: string;
  picks: (Item & { isRevisit: boolean })[];
  stretch: (Item & { newAttributes: string[] }) | null;
}

const ATTIKAN = 'seed-coffee-blue-tokai-attikan';
const PERSONAS = ['BEGINNER', 'INSTANT_LOVER', 'EXPLORER', 'ENTHUSIAST'] as const;

describe('Coffee DNA and recommendations (live PostgreSQL)', () => {
  const suffix = randomUUID().slice(0, 8);
  const users: Actor[] = [];
  const coffeeIds: string[] = [];
  let api: Awaited<ReturnType<typeof startApp>>;
  let attributeIds: Record<string, string>;

  const newUser = async (role: string) => {
    const user = await api.signUp(role, suffix);
    users.push(user);
    return user;
  };
  const call = <T>(actor: Actor, method: string, path: string, body?: unknown) =>
    api.request<T>(method, path, { cookie: actor.cookie, body });
  const getDna = async (actor: Actor) => {
    const { status, body } = await call<DnaBody>(actor, 'GET', '/coffee-dna');
    assert.strictEqual(status, 200);
    return body;
  };
  const getPicks = async (actor: Actor, params = '') => {
    const path = `/recommendations?${params}`;
    const { status, body } = await call<RecommendationsBody>(actor, 'GET', path);
    assert.strictEqual(status, 200);
    return body;
  };
  const setPreferences = (
    actor: Actor,
    experienceTier: string,
    liked: string[] = [],
    disliked: string[] = [],
  ) =>
    call<DnaBody>(actor, 'PUT', '/coffee-dna/preferences', {
      experienceTier,
      likedAttributeIds: liked,
      dislikedAttributeIds: disliked,
    });
  const log = async (actor: Actor, coffeeId: string, rating: number, extra = {}) => {
    const response = await call<{ brewLog: { id: string } }>(actor, 'POST', '/brew-logs', {
      coffeeId,
      rating,
      brewMethod: 'INSTANT',
      ...extra,
    });
    assert.strictEqual(response.status, 201, JSON.stringify(response.body));
    return response.body.brewLog.id;
  };
  const scoreOf = (dna: DnaBody, name: string) =>
    dna.dimensions.flatMap(({ topAttributes }) => topAttributes).find((a) => a.name === name)
      ?.score;

  /** The stored row must equal a rebuild made here from the raw logs, field by field. */
  const assertSnapshotMatchesLogs = async ({ id: userId }: Actor) => {
    const logs = await prisma.brewLog.findMany({ where: { userId } });
    const coffees = await prisma.coffee.findMany({
      where: { id: { in: logs.map(({ coffeeId }) => coffeeId) } },
      include: { coffeeAttributes: true },
    });
    const expected = buildSnapshot(
      logs,
      coffees.map(({ id, format, source, coffeeAttributes }) => ({
        id,
        format,
        isCustom: source === 'USER_CUSTOM',
        attributes: coffeeAttributes.map(({ attributeId, strength }) => ({
          id: attributeId,
          strength,
        })),
      })),
    );
    const row = await prisma.userCoffeeDna.findUniqueOrThrow({ where: { userId } });
    const { evidence, logCount, totalWeight, instantWeight, favoriteMethod } = row;
    assert.deepStrictEqual(
      { evidence, logCount, totalWeight, instantWeight, favoriteMethod },
      expected,
    );
    assert.strictEqual(row.engineVersion, ENGINE_VERSION);
    return expected;
  };

  const seededCoffees = async () =>
    (
      await prisma.coffee.findMany({
        where: { id: { startsWith: 'seed-coffee-' } },
        select: coffeeWithAttributesSelect,
      })
    ).map(toCoffeeWithAttributes);

  before(async () => {
    api = await startApp();
    const attributes = await prisma.attribute.findMany({ select: { id: true, name: true } });
    attributeIds = Object.fromEntries(attributes.map(({ id, name }) => [name, id]));
  });

  after(async () => {
    try {
      await prisma.user.deleteMany({ where: { id: { in: users.map(({ id }) => id) } } });
      await prisma.coffee.deleteMany({ where: { id: { in: coffeeIds } } });
    } finally {
      await api?.app.close();
    }
  });

  it('answers 401 without a session, and the old per-coffee route is gone', async () => {
    for (const [method, path] of [
      ['GET', '/coffee-dna'],
      ['PUT', '/coffee-dna/preferences'],
      ['GET', '/recommendations'],
    ]) {
      assert.strictEqual((await api.request(method, path)).status, 401, `${method} ${path}`);
    }
    const user = await newUser('Oldroute');
    assert.strictEqual((await call(user, 'GET', `/coffee-dna/${ATTIKAN}`)).status, 404);
  });

  it('has every persona baseline attribute, and intensity only on scaled categories', async () => {
    const names = Object.values(PERSONA_BASELINES).flatMap((baseline) => Object.keys(baseline));
    assert.deepStrictEqual(
      names.filter((name) => !attributeIds[name]),
      [],
    );
    const scaled = ['BODY', 'ACIDITY', 'SWEETNESS', 'BITTERNESS'];
    for (const { name, category, intensity } of await prisma.attribute.findMany({
      where: { coffeeAttributes: { some: { coffeeId: { startsWith: 'seed-coffee-' } } } },
    })) {
      assert.strictEqual(intensity !== null, scaled.includes(category), name);
      assert.ok(intensity === null || (intensity > 0 && intensity <= 1), name);
    }
  });

  it('gives the worked example: one 5 star Attikan Estate as a beginner', async () => {
    const user = await newUser('Worked');
    const before = await getDna(user);
    assert.deepStrictEqual(
      [before.stage, before.persona, before.logCount, before.dimensions.length],
      ['BASELINE', 'BEGINNER', 0, 8],
    );
    assert.deepStrictEqual([before.likedAttributeIds, before.dislikedAttributeIds], [[], []]);
    await log(user, ATTIKAN, 5, { brewMethod: 'POUR_OVER' });

    const dna = await getDna(user);
    assert.strictEqual(dna.stage, 'FORMING');
    assert.strictEqual(scoreOf(dna, 'Chocolate'), 76);
    assert.strictEqual(scoreOf(dna, 'Nutty'), 64);
    assert.deepStrictEqual(dna.habits, { instantShare: 0, favoriteMethod: 'POUR_OVER' });
    const { evidence } = await assertSnapshotMatchesLogs(user);
    const [signal, weight] = evidence[attributeIds.Chocolate];
    assert.strictEqual(((2 * 0.3 + signal) / (2 + weight)).toFixed(3), '0.517');
  });

  it('keeps the snapshot equal to a full rebuild through every kind of change', async () => {
    const user = await newUser('Snapshot');
    const custom = await call<{ id: string }>(user, 'POST', '/custom-coffees', {
      name: `Home ${suffix}`,
      format: 'GROUND',
      attributes: [{ attributeId: attributeIds.Berry, strength: 5 }],
    });
    coffeeIds.push(custom.body.id);
    const ids = [
      await log(user, ATTIKAN, 5, { brewedAt: '2026-01-03T07:11:13Z' }),
      await log(user, 'seed-coffee-nescafe-gold', 2, { brewedAt: '2026-04-19T21:05:59Z' }),
      await log(user, ATTIKAN, 4, { brewedAt: '2026-06-30T12:00:01Z' }),
      await log(user, custom.body.id, 5, { brewedAt: '2026-05-05T05:05:05Z' }),
    ];
    const created = await assertSnapshotMatchesLogs(user);
    assert.strictEqual(created.logCount, 4);

    const patch = { rating: 1, brewMethod: 'MOKA_POT', brewedAt: '2026-09-09T09:09:09Z' };
    assert.strictEqual((await call(user, 'PATCH', `/brew-logs/${ids[1]}`, patch)).status, 200);
    assert.notDeepStrictEqual(await assertSnapshotMatchesLogs(user), created);

    // Changing the custom coffee's notes moves the evidence of past logs.
    const path = `/custom-coffees/${custom.body.id}`;
    const attributes = [{ attributeId: attributeIds.Jasmine, strength: 2 }];
    assert.strictEqual((await call(user, 'PATCH', path, { attributes })).status, 200);
    const retagged = await assertSnapshotMatchesLogs(user);
    assert.ok(retagged.evidence[attributeIds.Jasmine]);
    assert.ok(!retagged.evidence[attributeIds.Berry]);

    assert.strictEqual((await call(user, 'PATCH', path, { format: 'INSTANT' })).status, 200);
    assert.ok((await assertSnapshotMatchesLogs(user)).instantWeight > retagged.instantWeight);

    for (const id of ids) {
      assert.strictEqual((await call(user, 'DELETE', `/brew-logs/${id}`)).status, 204);
      await assertSnapshotMatchesLogs(user);
    }
    const empty = await getDna(user);
    assert.deepStrictEqual([empty.stage, empty.logCount], ['BASELINE', 0]);
  });

  it('stays correct when logs and a custom coffee change at the same time', async () => {
    const user = await newUser('Busy');
    const custom = await call<{ id: string }>(user, 'POST', '/custom-coffees', {
      name: `Busy ${suffix}`,
      format: 'INSTANT',
    });
    coffeeIds.push(custom.body.id);
    const statuses = await Promise.all([
      ...[1, 2, 3, 4, 5].map((rating) => log(user, custom.body.id, rating).then(() => 201)),
      ...[1, 2, 3, 4, 5].map((strength) =>
        call(user, 'PATCH', `/custom-coffees/${custom.body.id}`, {
          attributes: [{ attributeId: attributeIds.Nutty, strength }],
        }).then(({ status }) => status),
      ),
    ]);
    assert.ok(statuses.every((status) => status === 200 || status === 201));
    assert.strictEqual((await assertSnapshotMatchesLogs(user)).logCount, 5);
  });

  it('rebuilds a missing or outdated snapshot on read', async () => {
    const user = await newUser('Older');
    // Written directly, like logs from before Coffee DNA existed.
    await prisma.brewLog.create({
      data: { userId: user.id, coffeeId: ATTIKAN, brewMethod: 'ESPRESSO', rating: 5 },
    });
    assert.strictEqual(await prisma.userCoffeeDna.count({ where: { userId: user.id } }), 0);
    const dna = await getDna(user);
    assert.deepStrictEqual([dna.logCount, scoreOf(dna, 'Chocolate')], [1, 76]);
    await assertSnapshotMatchesLogs(user);

    const outdated = { engineVersion: ENGINE_VERSION - 1, evidence: {}, logCount: 99 };
    await prisma.userCoffeeDna.update({ where: { userId: user.id }, data: outdated });
    assert.strictEqual((await getPicks(user)).basis, 'PERSONALIZED'); // this read rebuilds too
    await assertSnapshotMatchesLogs(user);

    // Parallel first reads must not collide.
    await prisma.userCoffeeDna.delete({ where: { userId: user.id } });
    const reads = await Promise.all(Array.from({ length: 6 }, () => getDna(user)));
    assert.ok(reads.every(({ logCount }) => logCount === 1));
  });

  it('applies new preferences immediately without touching the evidence', async () => {
    const user = await newUser('Prefs');
    await log(user, ATTIKAN, 5);
    const snapshotBefore = await assertSnapshotMatchesLogs(user);
    const { Berry, Chocolate } = attributeIds;

    const updated = await setPreferences(user, 'EXPLORER', [Berry], [Chocolate]);
    assert.strictEqual(updated.status, 200);
    assert.strictEqual(updated.body.persona, 'EXPLORER');
    assert.ok(updated.body.onboardedAt);
    assert.deepStrictEqual(updated.body.likedAttributeIds, [Berry]);
    assert.deepStrictEqual(updated.body.dislikedAttributeIds, [Chocolate]);
    assert.strictEqual(scoreOf(updated.body, 'Berry'), 80); // prior +0.6
    assert.strictEqual(scoreOf(updated.body, 'Chocolate'), undefined); // (-1.2 + 0.9) / 2.9 < 0
    assert.deepStrictEqual(await getDna(user), updated.body);
    assert.deepStrictEqual(await assertSnapshotMatchesLogs(user), snapshotBefore);
    assert.strictEqual((await getPicks(user)).persona, 'EXPLORER');
    const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    assert.strictEqual(row.experienceTier, 'EXPLORER');

    // A PUT replaces the answers, but keeps when they were first given.
    const cleared = await setPreferences(user, 'BEGINNER');
    assert.strictEqual(scoreOf(cleared.body, 'Chocolate'), 76);
    assert.deepStrictEqual(
      [cleared.body.likedAttributeIds, cleared.body.dislikedAttributeIds],
      [[], []],
    );
    assert.strictEqual(cleared.body.onboardedAt, updated.body.onboardedAt);
  });

  it('works when preferences are the very first thing a user does', async () => {
    const user = await newUser('Onboard');
    const { status, body } = await setPreferences(user, 'ENTHUSIAST', [attributeIds.Jasmine]);
    assert.deepStrictEqual([status, body.persona, body.logCount], [200, 'ENTHUSIAST', 0]);
    await assertSnapshotMatchesLogs(user);
  });

  it('rejects invalid preferences and changes nothing', async () => {
    const user = await newUser('Badprefs');
    const { Berry, Bold } = attributeIds;
    const eleven = Object.values(attributeIds).slice(0, 11);
    assert.strictEqual((await setPreferences(user, 'EXPLORER', [Berry])).status, 200);
    const before = await getDna(user);

    for (const [expected, tier, liked, disliked] of [
      [400, 'BEGINNER', [Berry, Bold], [Bold]], // overlap
      [400, 'BEGINNER', eleven, []],
      [400, 'BEGINNER', [], eleven],
      [400, 'BEGINNER', [Berry, Berry], []],
      [400, 'BEGINNER', [''], []],
      [400, 'BARISTA', [], []],
      [404, 'BEGINNER', [Berry, 'missing'], []],
      [404, 'BEGINNER', [], ['missing']],
    ] as [number, string, string[], string[]][]) {
      const { status } = await setPreferences(user, tier, liked, disliked);
      assert.strictEqual(status, expected, `${tier} ${liked.length}/${disliked.length}`);
    }
    const partial = await call(user, 'PUT', '/coffee-dna/preferences', {
      experienceTier: 'BEGINNER',
    });
    assert.strictEqual(partial.status, 400);
    assert.deepStrictEqual(await getDna(user), before);
  });

  it('gives every persona the approved cold-start picks from the seeded catalog', async () => {
    const coffees = await seededCoffees();
    const expected: Record<ExperienceTier, [top: string[], stretch: string]> = {
      BEGINNER: [
        ['Nescafé Gold', 'Attikan Estate', 'Sleepy Owl Original Instant'],
        'Silver Oak Café Blend',
      ],
      INSTANT_LOVER: [
        ['Nescafé Classic', 'Nescafé Gold', 'Sleepy Owl Original Instant'],
        'Silver Oak Café Blend',
      ],
      EXPLORER: [
        ['Kerehaklu Estate Micro-Lot', 'Sankalp Series: Ratnagiri', 'Project Pearl'],
        'Davidoff Rich Aroma',
      ],
      ENTHUSIAST: [
        ['Sankalp Series: Ratnagiri', 'Kerehaklu Estate Micro-Lot', 'Yirgacheffe Reserve'],
        'Davidoff Rich Aroma',
      ],
    };
    for (const persona of PERSONAS) {
      const { basis, picks, stretch } = recommend({
        profile: {
          persona,
          snapshot: buildSnapshot([], []),
          likedAttributeIds: [],
          dislikedAttributeIds: [],
          onboardedAt: null,
        },
        coffees,
        ratings: new Map(),
        limit: 5,
      });
      assert.strictEqual(basis, 'BASELINE');
      assert.strictEqual(picks.length, 5);
      assert.deepStrictEqual(
        [picks.slice(0, 3).map(({ coffee }) => coffee.name), stretch?.coffee.name],
        expected[persona],
        persona,
      );
    }
  });

  it('serves concrete, reasoned picks for every persona over HTTP', async () => {
    const user = await newUser('Personas');
    const known = new Set(Object.keys(attributeIds));
    for (const persona of PERSONAS) {
      assert.strictEqual((await setPreferences(user, persona)).status, 200);
      const body = await getPicks(user);
      assert.deepStrictEqual([body.basis, body.persona], ['BASELINE', persona]);
      assert.strictEqual(body.picks.length, 5);
      assert.ok(body.stretch && body.stretch.newAttributes.length > 0);
      for (const { reasons, matchScore } of [...body.picks, body.stretch]) {
        assert.ok(reasons.length >= 1 && reasons.length <= 3);
        assert.ok(matchScore >= 50 && matchScore <= 100);
        for (const { code, text } of reasons) {
          const isConcrete =
            code === 'FORMAT_FIT' || code === 'PROVENANCE'
              ? /coffee|Traceable: \S/.test(text)
              : [...known].some((name) => text.includes(name));
          assert.ok(isConcrete, `${code}: ${text}`);
        }
      }
      const ids = [...body.picks, body.stretch].map(({ coffee }) => coffee.id);
      assert.strictEqual(new Set(ids).size, ids.length);
    }
  });

  it('explains personalized picks with the coffee they rated', async () => {
    const user = await newUser('Similar');
    await log(user, 'seed-coffee-subko-ratnagiri', 5);
    const { basis, picks, stretch } = await getPicks(user, 'limit=10');
    assert.strictEqual(basis, 'PERSONALIZED');
    const shown = [...picks, ...(stretch ? [stretch] : [])];
    const texts = shown.flatMap(({ reasons }) => reasons).map(({ text }) => text);
    assert.ok(
      texts.some((text) =>
        /^Shares .+ with Sankalp Series: Ratnagiri, which you rated 5 stars\.$/.test(text),
      ),
    );
    const revisits = picks.filter(({ isRevisit }) => isRevisit).map(({ coffee }) => coffee.id);
    assert.ok(
      shown.every(
        ({ coffee }) => coffee.id !== 'seed-coffee-subko-ratnagiri' || revisits.includes(coffee.id),
      ),
    );
  });

  it('never recommends or names a coffee that is not public', async () => {
    const user = await newUser('Hidden');
    const secret = `zz${suffix}`;
    for (const [source, reviewStatus] of [
      ['USER_CUSTOM', 'DRAFT'],
      ['USER_CUSTOM', 'VERIFIED'],
      ['COMMUNITY', 'DRAFT'],
      ['COMMUNITY', 'PENDING_REVIEW'],
      ['COMMUNITY', 'REJECTED'],
      ['OFFICIAL', 'MERGED'],
    ] as const) {
      // The perfect beginner coffee, and rated 5 stars by this user: tempting on both paths.
      const { id } = await prisma.coffee.create({
        data: {
          name: `${secret} ${source} ${reviewStatus}`,
          format: 'INSTANT',
          source,
          reviewStatus,
          submittedByUserId: user.id,
          coffeeAttributes: {
            create: ['Approachable', 'Smooth'].map((name) => ({
              attributeId: attributeIds[name],
              strength: 5,
            })),
          },
        },
        select: { id: true },
      });
      coffeeIds.push(id);
    }
    const check = async () => {
      const body = await getPicks(user, 'limit=10');
      assert.ok(body.picks.length > 0);
      assert.ok(!JSON.stringify(body).includes(secret));
    };
    await check();
    await prisma.brewLog.createMany({
      data: coffeeIds.slice(-6).map((coffeeId) => ({
        userId: user.id,
        coffeeId,
        brewMethod: 'INSTANT' as const,
        rating: 5,
      })),
    });
    await prisma.userCoffeeDna.deleteMany({ where: { userId: user.id } });
    await check();
  });

  it('validates limit', async () => {
    const user = await newUser('Limit');
    assert.strictEqual((await getPicks(user, 'limit=2')).picks.length, 2);
    for (const limit of ['0', '11', 'abc', '1.5']) {
      const { status } = await call(user, 'GET', `/recommendations?limit=${limit}`);
      assert.strictEqual(status, 400, limit);
    }
  });
});
