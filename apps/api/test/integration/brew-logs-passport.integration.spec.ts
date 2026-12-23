import { assertLocalDatabase, startApp } from './support.ts';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert';
import { randomUUID } from 'node:crypto';
import { setTimeout } from 'node:timers/promises';
import { AttributeCategory, BrewMethod, prisma, Role } from '@brewquest/db';
import { BrewLogsService } from '../../dist/modules/brew-logs/services/brew-logs.service.js';
import { CoffeeDnaService } from '../../dist/modules/coffee-dna/services/coffee-dna.service.js';
import { PassportService } from '../../dist/modules/passport/services/passport.service.js';
import { PrismaService } from '../../dist/prisma/prisma.service.js';

assertLocalDatabase();

type Actor = { id: string; cookie: string };
interface LogBody {
  id: string;
  brewMethod: string;
  rating: number;
  brewedAt: string;
  tastingNotes: string | null;
  coffeeDoseGrams: number | null;
  waterAmountMl: number | null;
  coffee: { id: string; name: string; source: string };
}
interface WriteBody {
  brewLog: LogBody;
  unlocked: {
    card: { coffee: { id: string }; level: string; brewCount: number } | null;
    badges: { code: string; awardedAt: string }[];
  };
}
interface PassportBody {
  summary: { collected: number; total: number };
  cards: {
    coffee: { id: string };
    level: string;
    brewCount: number;
    firstBrewedAt: string;
    lastBrewedAt: string;
  }[];
  roasterStamps: { roaster: { id: string; name: string }; collected: number; total: number }[];
  badges: {
    code: string;
    earned: boolean;
    awardedAt: string | null;
    progress: number;
    target: number;
  }[];
}

describe('Brew logs and Coffee Passport (live PostgreSQL)', () => {
  const suffix = randomUUID().slice(0, 8);
  const users: Actor[] = [];
  const coffeeIds: string[] = [];
  let api: Awaited<ReturnType<typeof startApp>>;
  let bob: Actor;
  let admin: Actor;
  let seeded: {
    id: string;
    format: string | null;
    roasterId: string | null;
    coffeeAttributes: { attribute: { id: string; category: string } }[];
  }[];

  /** Every test uses its own user, so tests cannot affect each other's passport. */
  const newUser = async (role: string) => {
    const user = await api.signUp(role, suffix);
    users.push(user);
    return user;
  };
  const post = (actor: Actor, body: Record<string, unknown>) =>
    api.request<WriteBody>('POST', '/brew-logs', { cookie: actor.cookie, body });
  const log = async (actor: Actor, coffeeId: string, extra: Record<string, unknown> = {}) => {
    const response = await post(actor, { coffeeId, brewMethod: 'INSTANT', rating: 4, ...extra });
    assert.strictEqual(response.status, 201, JSON.stringify(response.body));
    return response.body;
  };
  const patch = (actor: Actor, id: string, body: Record<string, unknown>) =>
    api.request<WriteBody>('PATCH', `/brew-logs/${id}`, { cookie: actor.cookie, body });
  const remove = (actor: Actor, id: string) =>
    api.request('DELETE', `/brew-logs/${id}`, { cookie: actor.cookie });
  const list = (actor: Actor, params = '') =>
    api.request<{ items: LogBody[]; page: number; limit: number; total: number }>(
      'GET',
      `/brew-logs?${params}`,
      { cookie: actor.cookie },
    );
  const passport = async (actor: Actor) => {
    const { status, body } = await api.request<PassportBody>('GET', '/passport', {
      cookie: actor.cookie,
    });
    assert.strictEqual(status, 200);
    return body;
  };
  const earned = ({ badges }: PassportBody) =>
    badges.filter((badge) => badge.earned).map(({ code }) => code);
  const codes = ({ unlocked }: WriteBody) => unlocked.badges.map(({ code }) => code);
  const createCustom = async (actor: Actor) => {
    const { status, body } = await api.request<{ id: string }>('POST', '/custom-coffees', {
      cookie: actor.cookie,
      body: { name: `Home blend ${suffix}`, format: 'INSTANT' },
    });
    assert.strictEqual(status, 201);
    coffeeIds.push(body.id);
    return body.id;
  };
  /** Everything stored for a user, to prove that nothing changed. */
  const snapshot = async ({ id: userId }: Actor) => ({
    logs: await prisma.brewLog.findMany({ where: { userId }, orderBy: { id: 'asc' } }),
    entries: await prisma.passportEntry.findMany({
      where: { userId },
      orderBy: { coffeeId: 'asc' },
    }),
    badges: await prisma.passportBadge.findMany({
      where: { userId },
      orderBy: { badgeCode: 'asc' },
    }),
    dna: await prisma.userCoffeeDna.findUnique({ where: { userId } }),
  });

  before(async () => {
    api = await startApp();
    bob = await newUser('Logbob');
    admin = await newUser('Logadmin');
    await prisma.user.update({ where: { id: admin.id }, data: { role: Role.ADMIN } });
    seeded = await prisma.coffee.findMany({
      where: { id: { startsWith: 'seed-coffee-' } },
      select: {
        id: true,
        format: true,
        roasterId: true,
        coffeeAttributes: { select: { attribute: { select: { id: true, category: true } } } },
      },
      orderBy: { id: 'asc' },
    });
    assert.strictEqual(seeded.length, 14);
  });

  after(async () => {
    try {
      // Users first: their logs cascade, and a coffee with logs cannot be deleted.
      await prisma.user.deleteMany({ where: { id: { in: users.map(({ id }) => id) } } });
      await prisma.coffee.deleteMany({ where: { id: { in: coffeeIds } } });
    } finally {
      await api?.app.close();
    }
  });

  it('answers 401 on every route without a session', async () => {
    for (const [method, path] of [
      ['GET', '/brew-logs'],
      ['POST', '/brew-logs'],
      ['GET', '/brew-logs/x'],
      ['PATCH', '/brew-logs/x'],
      ['DELETE', '/brew-logs/x'],
      ['GET', '/passport'],
    ]) {
      assert.strictEqual((await api.request(method, path)).status, 401, `${method} ${path}`);
    }
  });

  it('starts with an empty passport that lists all ten badges', async () => {
    const body = await passport(await newUser('Empty'));
    assert.strictEqual(body.summary.collected, 0);
    assert.ok(body.summary.total >= 14);
    assert.deepStrictEqual([body.cards, body.roasterStamps], [[], []]);
    assert.strictEqual(body.badges.length, 10);
    assert.ok(body.badges.every((b) => !b.earned && b.awardedAt === null && b.progress === 0));
  });

  it('logs instant coffee with only a coffee, method and rating', async () => {
    const user = await newUser('Instant');
    const { brewLog, unlocked } = await log(user, seeded[0].id);
    assert.strictEqual(brewLog.rating, 4);
    assert.strictEqual(brewLog.coffeeDoseGrams, null);
    assert.ok(Math.abs(Date.parse(brewLog.brewedAt) - Date.now()) < 60_000);
    assert.strictEqual(unlocked.card?.coffee.id, seeded[0].id);
    assert.strictEqual(unlocked.card?.level, 'DISCOVERED');
    assert.deepStrictEqual(
      unlocked.badges.map(({ code }) => code),
      ['FIRST_CUP'],
    );
  });

  it('rejects bad input with 400 and ignores a userId in the body', async () => {
    const user = await newUser('Invalid');
    const valid = { coffeeId: seeded[0].id, brewMethod: 'INSTANT', rating: 4 };
    const inMinutes = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
    for (const bad of [{ rating: 6 }, { rating: 0 }, { brewMethod: 'TEA' }]) {
      assert.strictEqual((await post(user, { ...valid, ...bad })).status, 400);
    }
    assert.strictEqual((await post(user, { ...valid, brewedAt: inMinutes(6) })).status, 400);
    assert.strictEqual((await list(user)).body.total, 0);

    const { brewLog } = await log(user, seeded[0].id, { userId: bob.id, brewedAt: inMinutes(3) });
    const row = await prisma.brewLog.findUniqueOrThrow({ where: { id: brewLog.id } });
    assert.strictEqual(row.userId, user.id);
    const future = await patch(user, brewLog.id, { brewedAt: inMinutes(6) });
    assert.strictEqual(future.status, 400);
  });

  it('enforces the rating range in the database too', async () => {
    const data = { userId: bob.id, coffeeId: seeded[0].id, brewMethod: BrewMethod.OTHER };
    for (const rating of [0, 6]) {
      await assert.rejects(
        prisma.brewLog.create({ data: { ...data, rating } }),
        /brew_log_rating_check/,
      );
    }
  });

  it('keeps one card with brewCount 2 when the same coffee is logged twice', async () => {
    const user = await newUser('Twice');
    const coffeeId = seeded[0].id;
    await log(user, coffeeId, { brewedAt: '2026-03-02T08:00:00Z' });
    // Logged second but brewed earlier.
    const second = await log(user, coffeeId, { brewedAt: '2026-03-01T08:00:00Z' });
    assert.deepStrictEqual(second.unlocked, { card: null, badges: [] });

    assert.strictEqual(await prisma.passportEntry.count({ where: { userId: user.id } }), 1);
    const { cards, summary, roasterStamps } = await passport(user);
    assert.strictEqual(summary.collected, 1);
    assert.strictEqual(cards.length, 1);
    assert.strictEqual(cards[0].brewCount, 2);
    assert.strictEqual(cards[0].firstBrewedAt, '2026-03-01T08:00:00.000Z');
    assert.strictEqual(cards[0].lastBrewedAt, '2026-03-02T08:00:00.000Z');
    assert.strictEqual(roasterStamps.length, 1);
    assert.strictEqual(roasterStamps[0].collected, 1);
    assert.strictEqual(
      roasterStamps[0].total,
      seeded.filter(({ roasterId }) => roasterId === seeded[0].roasterId).length,
    );
  });

  it('counts 10 concurrent logs of the same coffee exactly', async () => {
    const user = await newUser('Parallel');
    const results = await Promise.all(Array.from({ length: 10 }, () => log(user, seeded[0].id)));
    const { cards } = await passport(user);
    assert.deepStrictEqual(
      cards.map(({ brewCount, level }) => ({ brewCount, level })),
      [{ brewCount: 10, level: 'FAMILIAR' }],
    );
    // The card and badge are announced once, not ten times.
    assert.strictEqual(results.filter(({ unlocked }) => unlocked.card).length, 1);
    assert.strictEqual(results.flatMap(codes).length, 1);

    // Concurrent deletes and creates together: 10 - 6 + 4.
    await Promise.all([
      ...results.slice(0, 6).map(({ brewLog }) => remove(user, brewLog.id)),
      ...Array.from({ length: 4 }, () => log(user, seeded[0].id)),
    ]);
    assert.strictEqual((await passport(user)).cards[0].brewCount, 8);
  });

  it('awards every badge from real data, then reverses all of it as logs are deleted', async () => {
    const user = await newUser('Collector');
    const methods = Object.values(BrewMethod).slice(0, 6);
    const logs: WriteBody[] = [];
    for (const [index, { id }] of seeded.entries()) {
      logs.push(await log(user, id, { brewMethod: methods[index % methods.length] }));
    }
    const full = await passport(user);
    assert.strictEqual(full.summary.collected, 14);
    assert.strictEqual(earned(full).length, 10);
    assert.deepStrictEqual(logs.flatMap(codes).sort(), earned(full).sort());
    assert.ok(full.badges.every(({ progress, target }) => progress === target));

    // Delete in order; after each step the badges must match a count made from the seed data.
    for (const [index, { brewLog }] of logs.entries()) {
      assert.strictEqual((await remove(user, brewLog.id)).status, 204);
      const left = seeded.slice(index + 1);
      const distinct = (values: unknown[]) => new Set(values).size;
      const roasters = distinct(left.map(({ roasterId }) => roasterId));
      const methodCount = distinct(left.map((_, i) => (index + 1 + i) % methods.length));
      const flavors = distinct(
        left
          .flatMap(({ coffeeAttributes }) => coffeeAttributes)
          .filter(({ attribute }) => attribute.category === AttributeCategory.FLAVOR)
          .map(({ attribute }) => attribute.id),
      );
      const instant = left.filter(({ format }) => format === 'INSTANT').length;
      const expected = Object.entries({
        FIRST_CUP: left.length >= 1,
        COLLECTOR_5: left.length >= 5,
        COLLECTOR_10: left.length >= 10,
        ROASTERS_3: roasters >= 3,
        ROASTERS_6: roasters >= 6,
        METHODS_3: methodCount >= 3,
        METHODS_6: methodCount >= 6,
        FLAVORS_3: flavors >= 3,
        FLAVORS_6: flavors >= 6,
        INSTANT_3: instant >= 3,
      })
        .filter(([, isEarned]) => isEarned)
        .map(([code]) => code);
      const current = await passport(user);
      assert.strictEqual(current.cards.length, left.length);
      assert.deepStrictEqual(earned(current), expected, `${left.length} coffees left`);
    }
    const { logs: noLogs, entries, badges, dna } = await snapshot(user);
    assert.deepStrictEqual([noLogs, entries, badges], [[], [], []]);
    assert.deepStrictEqual([dna?.logCount, dna?.evidence], [0, {}]);
  });

  it('lowers the count first and removes the card only at 0', async () => {
    const user = await newUser('Undo');
    const first = await log(user, seeded[0].id, { brewedAt: '2026-03-01T08:00:00Z' });
    const second = await log(user, seeded[0].id, { brewedAt: '2026-03-02T08:00:00Z' });
    await remove(user, first.brewLog.id);
    const { cards } = await passport(user);
    assert.strictEqual(cards[0].brewCount, 1);
    assert.strictEqual(cards[0].firstBrewedAt, '2026-03-02T08:00:00.000Z');
    await remove(user, second.brewLog.id);
    const empty = await passport(user);
    assert.deepStrictEqual([empty.cards, earned(empty)], [[], []]);
  });

  it('moves the card when a log is changed to another coffee', async () => {
    const user = await newUser('Mover');
    const { brewLog } = await log(user, seeded[0].id, { tastingNotes: ' Cocoa ', rating: 3 });
    assert.strictEqual(brewLog.tastingNotes, 'Cocoa');
    const { status, body } = await patch(user, brewLog.id, {
      coffeeId: seeded[1].id,
      tastingNotes: null,
    });
    assert.strictEqual(status, 200);
    assert.strictEqual(body.brewLog.coffee.id, seeded[1].id);
    assert.strictEqual(body.brewLog.tastingNotes, null);
    assert.strictEqual(body.brewLog.rating, 3);
    assert.strictEqual(body.unlocked.card?.coffee.id, seeded[1].id);
    assert.deepStrictEqual(
      (await passport(user)).cards.map(({ coffee }) => coffee.id),
      [seeded[1].id],
    );
  });

  it('rolls back the log, passport and Coffee DNA together when anything fails', async () => {
    const user = await newUser('Rollback');
    const { brewLog } = await log(user, seeded[0].id);
    const before = await snapshot(user);

    const prismaService = api.app.get(PrismaService);
    const real = api.app.get(PassportService);
    const realDna = api.app.get(CoffeeDnaService);
    const failingPassport = {
      syncAfterLogWrite: async (...args: Parameters<PassportService['syncAfterLogWrite']>) => {
        await real.syncAfterLogWrite(...args);
        throw new Error('simulated failure');
      },
    } as unknown as PassportService;
    // Fails after the log, card, badges and Coffee DNA were all written in the transaction.
    const failingDna = {
      recalculate: async (...args: Parameters<CoffeeDnaService['recalculate']>) => {
        await realDna.recalculate(...args);
        throw new Error('simulated failure');
      },
    } as unknown as CoffeeDnaService;
    const dto = { coffeeId: seeded[1].id, brewMethod: BrewMethod.ESPRESSO, rating: 5 };
    for (const service of [
      new BrewLogsService(prismaService, failingPassport, realDna),
      new BrewLogsService(prismaService, real, failingDna),
    ]) {
      for (const attempt of [
        () => service.create(dto, user.id),
        () => service.update(brewLog.id, dto, user.id),
        () => service.remove(brewLog.id, user.id),
      ]) {
        await assert.rejects(attempt, /simulated failure/);
        assert.deepStrictEqual(await snapshot(user), before);
      }
    }
  });

  it('counts custom coffees for FIRST_CUP and methods, but never as a card', async () => {
    const user = await newUser('Custom');
    const coffeeId = await createCustom(user);
    const first = await log(user, coffeeId);
    assert.strictEqual(first.unlocked.card, null);
    assert.deepStrictEqual(codes(first), ['FIRST_CUP']);
    await log(user, coffeeId, { brewMethod: 'MOKA_POT' });
    assert.deepStrictEqual(codes(await log(user, coffeeId, { brewMethod: 'COLD_BREW' })), [
      'METHODS_3',
    ]);
    const body = await passport(user);
    assert.strictEqual(body.summary.collected, 0);
    assert.deepStrictEqual([body.cards, body.roasterStamps], [[], []]);
    assert.deepStrictEqual(earned(body), ['FIRST_CUP', 'METHODS_3']);
    assert.strictEqual(body.badges.find(({ code }) => code === 'INSTANT_3')?.progress, 0);

    // Nobody else can log it, and the answer is the same as for a coffee that does not exist.
    for (const actor of [bob, admin]) {
      for (const id of [coffeeId, 'missing']) {
        const response = await post(actor, { coffeeId: id, brewMethod: 'INSTANT', rating: 4 });
        assert.strictEqual(response.status, 404);
      }
    }
  });

  it('answers 409 when deleting a custom coffee that has logs, and 204 once they are gone', async () => {
    const user = await newUser('Conflict');
    const coffeeId = await createCustom(user);
    const { brewLog } = await log(user, coffeeId);
    const deleteCoffee = (actor: Actor) =>
      api.request('DELETE', `/custom-coffees/${coffeeId}`, { cookie: actor.cookie });

    assert.strictEqual((await deleteCoffee(user)).status, 409);
    assert.strictEqual((await deleteCoffee(bob)).status, 404); // does not reveal that it exists
    assert.strictEqual((await list(user)).body.total, 1);
    assert.strictEqual((await remove(user, brewLog.id)).status, 204);
    assert.strictEqual((await deleteCoffee(user)).status, 204);
  });

  it('never answers 500 when a custom coffee is logged and deleted at the same moment', async () => {
    const user = await newUser('Race');
    const outcomes = new Set<string>();
    // Head start of the log request in ms. The small ones overlap; the outer two make sure that
    // each side wins at least once, however busy the machine is.
    for (const headStart of [-250, -10, -5, 0, 4, 8, 12, 16, 20, 25, 30, 40, 60, 500]) {
      const coffeeId = await createCustom(user);
      const [logged, deleted] = await Promise.all([
        setTimeout(Math.max(0, -headStart)).then(() =>
          post(user, { coffeeId, brewMethod: 'INSTANT', rating: 4 }),
        ),
        setTimeout(Math.max(0, headStart)).then(() =>
          api.request('DELETE', `/custom-coffees/${coffeeId}`, { cookie: user.cookie }),
        ),
      ]);
      const outcome = `${logged.status}/${deleted.status}`;
      assert.ok(['201/409', '404/204'].includes(outcome), outcome);
      outcomes.add(outcome);
    }
    assert.strictEqual(outcomes.size, 2, 'both orders were exercised');
  });

  it('hides logs from everyone but their owner, including admins', async () => {
    const user = await newUser('Owner');
    const { brewLog } = await log(user, seeded[0].id);
    const path = `/brew-logs/${brewLog.id}`;
    const before = await snapshot(user);
    for (const { cookie } of [bob, admin]) {
      assert.strictEqual((await api.request('GET', path, { cookie })).status, 404);
      const body = { rating: 1 };
      assert.strictEqual((await api.request('PATCH', path, { cookie, body })).status, 404);
      assert.strictEqual((await api.request('DELETE', path, { cookie })).status, 404);
    }
    assert.deepStrictEqual(await snapshot(user), before);
    assert.strictEqual((await list(admin)).body.total, 0);
    const own = await api.request<LogBody>('GET', path, { cookie: user.cookie });
    assert.strictEqual(own.status, 200);
    assert.strictEqual(own.body.coffee.id, seeded[0].id);
    assert.ok(!('userId' in own.body));
  });

  it('lists newest first with stable pages and filters', async () => {
    const user = await newUser('Lister');
    const sameTime = '2026-03-05T08:00:00Z';
    for (const [index, brewedAt] of [
      '2026-03-01T08:00:00Z',
      '2026-03-09T08:00:00Z',
      sameTime,
      sameTime,
      sameTime,
    ].entries()) {
      await log(user, seeded[index % 2].id, {
        brewedAt,
        brewMethod: index === 0 ? 'FRENCH_PRESS' : 'INSTANT',
      });
    }
    const all = (await list(user)).body;
    assert.deepStrictEqual([all.page, all.limit, all.total], [1, 20, 5]);
    const sorted = [...all.items].sort(
      (a, b) => Date.parse(b.brewedAt) - Date.parse(a.brewedAt) || (a.id < b.id ? 1 : -1),
    );
    assert.deepStrictEqual(all.items, sorted);

    const paged: LogBody[] = [];
    for (const page of [1, 2, 3]) {
      paged.push(...(await list(user, `limit=2&page=${page}`)).body.items);
    }
    assert.deepStrictEqual(paged, all.items);
    assert.strictEqual((await list(user, `coffeeId=${seeded[1].id}`)).body.total, 2);
    assert.strictEqual((await list(user, 'brewMethod=FRENCH_PRESS')).body.total, 1);
    assert.strictEqual((await list(user, 'limit=51')).status, 400);
  });

  it('keeps logs and the card usable after a coffee is withdrawn, but blocks new logs', async () => {
    const user = await newUser('Withdrawn');
    const { id } = await prisma.coffee.create({
      data: {
        name: `Withdrawn ${suffix}`,
        format: 'INSTANT',
        source: 'COMMUNITY',
        reviewStatus: 'VERIFIED',
      },
      select: { id: true },
    });
    coffeeIds.push(id);
    const { brewLog } = await log(user, id);
    await prisma.coffee.update({ where: { id }, data: { reviewStatus: 'REJECTED' } });

    const path = `/brew-logs/${brewLog.id}`;
    assert.strictEqual((await api.request('GET', path, { cookie: user.cookie })).status, 200);
    assert.strictEqual((await patch(user, brewLog.id, { rating: 2, coffeeId: id })).status, 200);
    const again = await post(user, { coffeeId: id, brewMethod: 'INSTANT', rating: 4 });
    assert.strictEqual(again.status, 404);
    const { cards, summary } = await passport(user);
    assert.deepStrictEqual(
      cards.map(({ coffee }) => coffee.id),
      [id],
    );
    assert.ok(summary.total >= 15); // still counted for this user
  });

  it('deletes logs, cards, badges and Coffee DNA with the user', async () => {
    const user = await newUser('Leaver');
    await log(user, seeded[0].id);
    await prisma.user.delete({ where: { id: user.id } });
    assert.deepStrictEqual(await snapshot(user), {
      logs: [],
      entries: [],
      badges: [],
      dna: null,
    });
  });
});
