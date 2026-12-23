import { assertLocalDatabase, startApp } from './support.ts';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert';
import { randomUUID } from 'node:crypto';
import {
  CoffeeFormat,
  CoffeeReviewStatus,
  CoffeeSource,
  prisma,
  PrismaClient,
  refreshCoffeeSearchText,
  Role,
} from '@brewquest/db';
import { SearchService } from '../../dist/modules/search/services/search.service.js';

assertLocalDatabase();

interface CoffeeBody {
  id: string;
  name: string;
  format: CoffeeFormat | null;
  source: CoffeeSource;
  origin: string | null;
  attributes: { id: string; name: string; category: string; strength: number | null }[];
  isMine?: boolean;
}
interface PageBody {
  items: CoffeeBody[];
  page: number;
  limit: number;
  total: number;
}
type Actor = { id: string; cookie: string };

const INTERNAL_FIELDS = [
  'searchText',
  'reviewStatus',
  'submittedByUserId',
  'reviewedByAdminId',
  'reviewNotes',
  'coffeeAttributes',
];

describe('Coffee Search and custom coffees (live PostgreSQL)', () => {
  const suffix = randomUUID().slice(0, 8);
  /** Made-up word that only this run's fixtures contain. */
  const marker = `zq${suffix}`;

  let api: Awaited<ReturnType<typeof startApp>>;
  let alice: Actor;
  let bob: Actor;
  let admin: Actor;
  /** Fixtures that must never be public, by "SOURCE/STATUS". */
  const hidden = new Map<string, string>();
  let bobCustomId = '';
  let attributeIds: Record<string, string>;

  const search = (params: string, cookie?: string) =>
    api.request<PageBody>('GET', `/search/coffees?${params}`, { cookie });
  const picker = (params: string, cookie: string) =>
    api.request<PageBody>('GET', `/search/coffee-picker?${params}`, { cookie });
  const names = ({ body }: { body: PageBody }) => body.items.map(({ name }) => name);
  const createCustom = async (actor: Actor, body: Record<string, unknown>) => {
    const response = await api.request<CoffeeBody>('POST', '/custom-coffees', {
      cookie: actor.cookie,
      body,
    });
    assert.strictEqual(response.status, 201, JSON.stringify(response.body));
    return response.body;
  };
  const submitCommunity = async (name: string) => {
    const response = await api.request<CoffeeBody>('POST', '/coffees', {
      cookie: alice.cookie,
      body: { name, origin: 'Colombia' },
    });
    assert.strictEqual(response.status, 201);
    return response.body.id;
  };
  const review = (id: string, body: Record<string, unknown>, actor = admin) =>
    api.request<CoffeeBody & { message: string }>('PATCH', `/coffees/${id}/review`, {
      cookie: actor.cookie,
      body,
    });

  before(async () => {
    api = await startApp();
    alice = await api.signUp('Alice', suffix);
    bob = await api.signUp('Bob', suffix);
    admin = await api.signUp('Admin', suffix);
    await prisma.user.update({ where: { id: admin.id }, data: { role: Role.ADMIN } });

    const attributes = await prisma.attribute.findMany({ select: { id: true, name: true } });
    attributeIds = Object.fromEntries(attributes.map(({ id, name }) => [name, id]));

    // Bob owns one coffee for every non-public combination, each findable by real queries too.
    for (const source of Object.values(CoffeeSource)) {
      for (const reviewStatus of Object.values(CoffeeReviewStatus)) {
        if (source !== CoffeeSource.USER_CUSTOM && reviewStatus === CoffeeReviewStatus.VERIFIED) {
          continue;
        }
        const { id } = await prisma.coffee.create({
          data: {
            name: `Nescafe Berry Instant ${marker} ${source} ${reviewStatus}`,
            format: CoffeeFormat.INSTANT,
            roast: 'Light',
            source,
            reviewStatus,
            submittedByUserId: bob.id,
            coffeeAttributes: { create: { attributeId: attributeIds.Berry, strength: 5 } },
          },
          select: { id: true },
        });
        await refreshCoffeeSearchText(prisma, id);
        hidden.set(`${source}/${reviewStatus}`, id);
      }
    }
    bobCustomId = hidden.get('USER_CUSTOM/DRAFT') as string;
  });

  after(async () => {
    try {
      const userIds = [alice, bob, admin].filter(Boolean).map(({ id }) => id);
      await prisma.coffee.deleteMany({ where: { submittedByUserId: { in: userIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    } finally {
      await api?.app.close();
    }
  });

  it('seeds every coffee with a format and search text', async () => {
    const seeded = await prisma.coffee.findMany({
      where: { id: { startsWith: 'seed-coffee-' } },
      select: { format: true, searchText: true },
    });
    assert.strictEqual(seeded.length, 14);
    assert.ok(seeded.every(({ format, searchText }) => format && searchText.length > 1));
    assert.strictEqual(seeded.filter(({ format }) => format === 'INSTANT').length, 6);
  });

  it('serves the real search query from the pg_trgm index on a larger catalog', async () => {
    const [index] = await prisma.$queryRaw<{ indexdef: string }[]>`
      SELECT indexdef FROM pg_indexes WHERE indexname = 'coffee_searchText_idx'`;
    assert.match(index.indexdef, /USING gin \("searchText" gin_trgm_ops\)/);

    // Rows are created inside a transaction that is always rolled back, so nothing can be left
    // behind even if the test process dies.
    const rollback = new Error('rollback');
    const client = new PrismaClient({ log: [{ emit: 'event', level: 'query' }] });
    const statements: { query: string; params: string }[] = [];
    client.$on('query', (event) => statements.push(event));
    let plan = '';
    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
            INSERT INTO "coffee" ("id", "name", "source", "reviewStatus", "updatedAt", "searchText")
            SELECT 'explain-' || i, 'Temporary ' || i, 'OFFICIAL', 'VERIFIED', now(),
              ' temporary ' || i || ' estate karnataka washed medium ' ||
              CASE WHEN i % 2000 = 0 THEN 'zanzibar' ELSE 'caramel' END
            FROM generate_series(1, 20000) AS i`;
          // What autovacuum does after bulk inserts: merge the GIN pending list and update
          // statistics. The planner is otherwise left alone (no enable_seqscan tricks).
          await tx.$queryRaw`SELECT gin_clean_pending_list('"coffee_searchText_idx"')`;
          await tx.$executeRaw`ANALYZE "coffee"`;

          statements.length = 0;
          const result = await new SearchService({ client: tx } as never).searchCatalog({
            q: 'zanzibar',
            page: 1,
            limit: 20,
          });
          assert.strictEqual(result.total, 10);

          const sent = statements.find(({ query }) => query.includes('LIKE'));
          assert.ok(sent, 'expected the service to send a LIKE query');
          const rows = await tx.$queryRawUnsafe<unknown[]>(
            `EXPLAIN (ANALYZE, FORMAT JSON) ${sent.query}`,
            ...(JSON.parse(sent.params) as unknown[]),
          );
          plan = JSON.stringify(rows);
          throw rollback;
        },
        { timeout: 60_000 },
      );
    } catch (error) {
      if (error !== rollback) throw error;
    } finally {
      await client.$disconnect();
      // Reclaim the rolled-back rows, statistics and index pages, so runs do not affect each other.
      await prisma.$executeRaw`VACUUM (ANALYZE) "coffee"`;
      await prisma.$executeRaw`REINDEX TABLE "coffee"`;
    }

    assert.match(plan, /"Index Name":"coffee_searchText_idx"/);
    assert.doesNotMatch(plan, /"Node Type":"Seq Scan"/);
    assert.strictEqual(await prisma.coffee.count({ where: { id: { startsWith: 'explain-' } } }), 0);
  });

  describe('GET /search/coffees', () => {
    it('matches accents, multiple words and word prefixes', async () => {
      assert.deepStrictEqual(names(await search('q=nescafe')), ['Nescafé Classic', 'Nescafé Gold']);
      assert.deepStrictEqual(
        names(await search(`q=${encodeURIComponent('NESCAFÉ')}`)),
        names(await search('q=nescafe')),
      );
      assert.deepStrictEqual(names(await search('q=instant%20caramel')), [
        'Nescafé Gold',
        'Sleepy Owl Original Instant',
      ]);
      assert.deepStrictEqual(names(await search('q=chikmag%20natural')), [
        'Kerehaklu Estate Micro-Lot',
        'Sankalp Series: Ratnagiri',
      ]);
    });

    it('finds "berry" and "berry light" without matching "Peaberry"', async () => {
      const berries = ['Kerehaklu Estate Micro-Lot', 'Sankalp Series: Ratnagiri'];
      assert.deepStrictEqual(names(await search('q=berry')), berries);
      assert.deepStrictEqual(names(await search('q=berry%20light')), berries);
      assert.deepStrictEqual(names(await search('q=peaberry')), ['Project Pearl']);
    });

    it('treats LIKE wildcards as punctuation and handles queries that match nothing', async () => {
      for (const q of ['%25', '_', '%25%25%25', '%5C', "'%3B--", '%00', 'nosuchcoffee']) {
        const response = await search(`q=${q}`);
        assert.strictEqual(response.status, 200, q);
        assert.deepStrictEqual(response.body.items, [], q);
        assert.strictEqual(response.body.total, 0, q);
      }
    });

    it('NEVER returns DRAFT, PENDING_REVIEW, REJECTED, MERGED or USER_CUSTOM coffees', async () => {
      assert.strictEqual(hidden.size, 13); // 2 sources x 4 statuses + USER_CUSTOM x 5
      const hiddenIds = new Set(hidden.values());
      const injected =
        `source=USER_CUSTOM&reviewStatus=DRAFT&submittedByUserId=${bob.id}` +
        `&includeMine=true&userId=${bob.id}&OR=1&AND=1`;
      const baseQueries = [
        `q=${marker}`,
        'q=nescafe',
        'q=berry%20light',
        'q=instant',
        'format=INSTANT',
        `attributeId=${attributeIds.Berry}`,
        'category=FLAVOR',
        'sort=newest',
        '',
      ];

      for (const cookie of [undefined, alice.cookie, bob.cookie, admin.cookie]) {
        for (const base of baseQueries) {
          for (const params of [base, `${base}&${injected}`]) {
            const { status, body } = await search(`${params}&limit=50`, cookie);
            assert.strictEqual(status, 200);
            assert.ok(body.total <= 50, 'the whole result must fit on the inspected page');
            assert.strictEqual(body.items.length, body.total);
            for (const item of body.items) {
              assert.ok(!hiddenIds.has(item.id), `${params} leaked ${item.name}`);
              assert.notStrictEqual(item.source, CoffeeSource.USER_CUSTOM);
              assert.ok(!('isMine' in item));
              for (const field of INTERNAL_FIELDS) assert.ok(!(field in item), field);
            }
          }
        }
        assert.strictEqual((await search(`q=${marker}`, cookie)).body.total, 0);
      }
    });

    it('combines filters: any format, all attributes, category and roaster', async () => {
      const roaster = await prisma.roaster.findUniqueOrThrow({ where: { name: 'Davidoff Café' } });
      const davidoff = await search(`roasterId=${roaster.id}`);
      assert.deepStrictEqual(names(davidoff), ['Davidoff Fine Aroma', 'Davidoff Rich Aroma']);

      const instant = await search('format=INSTANT&limit=50');
      assert.ok(instant.body.total >= 6);
      assert.ok(instant.body.items.every(({ format }) => format === 'INSTANT'));
      const both = await search('format=INSTANT&format=GROUND&limit=50');
      assert.ok(both.body.total > instant.body.total);

      const all = await search(
        `attributeId=${attributeIds.Caramel}&attributeId=${attributeIds.Creamy}`,
      );
      assert.deepStrictEqual(names(all), ['Silver Oak Café Blend', 'Sleepy Owl Original Instant']);

      const sweet = await search('category=SWEETNESS&q=davidoff');
      assert.deepStrictEqual(names(sweet), ['Davidoff Fine Aroma']);
      assert.ok(sweet.body.items[0].attributes.some(({ category }) => category === 'SWEETNESS'));
    });

    it('pages without gaps or repeats, and rejects invalid parameters', async () => {
      const whole = names(await search('q=instant&limit=50'));
      const paged: string[] = [];
      for (let page = 1; page <= Math.ceil(whole.length / 4); page += 1) {
        const response = await search(`q=instant&limit=4&page=${page}`);
        assert.strictEqual(response.body.total, whole.length);
        paged.push(...names(response));
      }
      assert.deepStrictEqual(paged, whole);
      assert.deepStrictEqual((await search('page=10000')).body.items, []);

      for (const params of ['limit=51', 'page=0', 'format=POD', 'sort=x', 'q=a&q=b']) {
        assert.strictEqual((await search(params)).status, 400, params);
      }
    });
  });

  describe('GET /search/coffee-picker', () => {
    it('requires a session', async () => {
      assert.strictEqual((await api.request('GET', '/search/coffee-picker')).status, 401);
    });

    it("returns the public catalog plus ONLY the caller's own custom coffees", async () => {
      const mine = await createCustom(alice, {
        name: `Home Blend ${marker}`,
        format: CoffeeFormat.GROUND,
      });

      const aliceResult = await picker(`q=${marker}`, alice.cookie);
      assert.deepStrictEqual(
        aliceResult.body.items.map(({ id, isMine }) => [id, isMine]),
        [[mine.id, true]],
      );

      // Bob sees his own custom coffees (any status), but not his unreviewed community ones.
      const bobResult = await picker(`q=${marker}&limit=50`, bob.cookie);
      const bobCustomIds = [...hidden]
        .filter(([key]) => key.startsWith('USER_CUSTOM/'))
        .map(([, id]) => id);
      assert.deepStrictEqual(bobResult.body.items.map(({ id }) => id).sort(), bobCustomIds.sort());
      assert.ok(bobResult.body.items.every(({ isMine }) => isMine === true));

      // Admins get no special access, and nobody can ask for another user's coffees.
      for (const params of [`q=${marker}`, `q=${marker}&userId=${bob.id}&source=USER_CUSTOM`]) {
        assert.strictEqual((await picker(params, admin.cookie)).body.total, 0);
      }

      const everything = await picker('limit=50', alice.cookie);
      assert.strictEqual(everything.body.items.length, everything.body.total);
      const custom = everything.body.items.filter(({ source }) => source === 'USER_CUSTOM');
      assert.deepStrictEqual(
        custom.map(({ id }) => id),
        [mine.id],
      );
      const catalog = everything.body.items.filter(({ isMine }) => !isMine);
      assert.ok(catalog.some(({ id }) => id === 'seed-coffee-nescafe-gold'));
      for (const item of everything.body.items) {
        for (const field of INTERNAL_FIELDS) assert.ok(!(field in item), field);
      }
    });
  });

  describe('/custom-coffees', () => {
    it('creates a private USER_CUSTOM + DRAFT coffee, ignoring server-owned fields', async () => {
      const created = await createCustom(alice, {
        name: '  Bru Gold  ',
        format: CoffeeFormat.INSTANT,
        origin: ' India ',
        roast: '   ',
        attributes: [
          { attributeId: attributeIds.Caramel, strength: 4 },
          { attributeId: attributeIds.Bold },
        ],
        source: 'OFFICIAL',
        reviewStatus: 'VERIFIED',
        submittedByUserId: bob.id,
        searchText: ' hacked',
      });
      assert.strictEqual(created.name, 'Bru Gold');
      assert.strictEqual(created.format, 'INSTANT');
      assert.strictEqual(created.source, 'USER_CUSTOM');
      assert.strictEqual(created.origin, 'India');
      assert.deepStrictEqual(
        created.attributes.map(({ name, strength }) => [name, strength]),
        [
          ['Caramel', 4],
          ['Bold', null],
        ],
      );
      for (const field of INTERNAL_FIELDS) assert.ok(!(field in created), field);

      const row = await prisma.coffee.findUniqueOrThrow({ where: { id: created.id } });
      assert.strictEqual(row.source, CoffeeSource.USER_CUSTOM);
      assert.strictEqual(row.reviewStatus, CoffeeReviewStatus.DRAFT);
      assert.strictEqual(row.submittedByUserId, alice.id);
      assert.strictEqual(row.roast, null);
      assert.strictEqual(row.searchText, ' bru gold instant india bold caramel');

      // Private everywhere else in the API.
      for (const path of [`/coffees/${created.id}`, `/coffees/${created.id}/attributes`]) {
        assert.strictEqual((await api.request('GET', path, { cookie: alice.cookie })).status, 404);
      }
      const list = await api.request<CoffeeBody[]>('GET', '/coffees');
      assert.ok(!list.body.some(({ id }) => id === created.id));
    });

    it('lists only the caller’s coffees, newest first, with paging', async () => {
      const newest = await createCustom(alice, { name: 'Newest', format: 'WHOLE_BEAN' });
      const response = await api.request<PageBody>('GET', '/custom-coffees?limit=1', {
        cookie: alice.cookie,
      });
      assert.deepStrictEqual(
        response.body.items.map(({ id }) => id),
        [newest.id],
      );
      assert.strictEqual(
        response.body.total,
        await prisma.coffee.count({
          where: { submittedByUserId: alice.id, source: CoffeeSource.USER_CUSTOM },
        }),
      );
      const adminList = await api.request<PageBody>('GET', '/custom-coffees', {
        cookie: admin.cookie,
      });
      assert.strictEqual(adminList.body.total, 0);
    });

    it('returns the same 404 to other users and admins as for a missing coffee', async () => {
      const before = await prisma.coffee.findUniqueOrThrow({ where: { id: bobCustomId } });
      for (const actor of [alice, admin]) {
        for (const [method, body] of [
          ['GET', undefined],
          ['PATCH', { name: 'Taken over' }],
          ['PATCH', { attributes: [] }],
          ['DELETE', undefined],
        ] as const) {
          const other = await api.request<{ message: string }>(
            method,
            `/custom-coffees/${bobCustomId}`,
            { cookie: actor.cookie, body },
          );
          const missing = await api.request<{ message: string }>(method, '/custom-coffees/nope', {
            cookie: actor.cookie,
            body,
          });
          assert.strictEqual(other.status, 404);
          assert.strictEqual(missing.status, 404);
          assert.strictEqual(
            other.body.message.replace(bobCustomId, 'X'),
            missing.body.message.replace('nope', 'X'),
          );
        }
      }
      const untouched = await prisma.coffee.findUniqueOrThrow({
        where: { id: bobCustomId },
        include: { coffeeAttributes: true },
      });
      assert.strictEqual(untouched.coffeeAttributes.length, 1);
      assert.deepStrictEqual(untouched.updatedAt, before.updatedAt);
      assert.strictEqual(untouched.name, before.name);
    });

    it('does not expose catalog or community coffees through /custom-coffees, even to their submitter', async () => {
      for (const id of ['seed-coffee-nescafe-gold', hidden.get('COMMUNITY/DRAFT')]) {
        for (const method of ['GET', 'PATCH', 'DELETE']) {
          const response = await api.request(method, `/custom-coffees/${id}`, {
            cookie: bob.cookie,
            body: method === 'PATCH' ? { name: 'x' } : undefined,
          });
          assert.strictEqual(response.status, 404, `${method} ${id}`);
        }
      }
    });

    it('updates only provided fields, clears with null, replaces attributes, and re-indexes', async () => {
      const { id } = await createCustom(alice, {
        name: 'Office Coffee',
        format: 'GROUND',
        origin: 'Brazil',
        farm: 'Fazenda',
        attributes: [{ attributeId: attributeIds.Nutty, strength: 3 }],
      });
      const patch = (body: Record<string, unknown>) =>
        api.request<CoffeeBody>('PATCH', `/custom-coffees/${id}`, { cookie: alice.cookie, body });

      const renamed = await patch({ name: `Desk ${marker}desk`, origin: null });
      assert.strictEqual(renamed.status, 200);
      assert.strictEqual(renamed.body.origin, null);
      assert.strictEqual(renamed.body.format, 'GROUND');
      assert.deepStrictEqual(
        renamed.body.attributes.map(({ name }) => name),
        ['Nutty'],
      );
      assert.strictEqual((await picker(`q=${marker}desk`, alice.cookie)).body.total, 1);

      const retagged = await patch({ attributes: [{ attributeId: attributeIds.Spiced }] });
      assert.deepStrictEqual(
        retagged.body.attributes.map(({ name }) => name),
        ['Spiced'],
      );
      assert.strictEqual((await picker(`q=${marker}desk%20spiced`, alice.cookie)).body.total, 1);
      assert.strictEqual((await picker(`q=${marker}desk%20nutty`, alice.cookie)).body.total, 0);

      assert.strictEqual((await patch({ name: null })).status, 400);
      assert.strictEqual((await patch({ name: '   ' })).status, 400);
      assert.strictEqual((await patch({ format: null })).status, 400);
      const row = await prisma.coffee.findUniqueOrThrow({ where: { id } });
      assert.strictEqual(row.source, CoffeeSource.USER_CUSTOM);
      assert.strictEqual(row.reviewStatus, CoffeeReviewStatus.DRAFT);
    });

    it('keeps search text correct under concurrent edits', async () => {
      const { id } = await createCustom(alice, { name: 'Race', format: 'GROUND' });
      const responses = await Promise.all(
        ['origin', 'region', 'farm', 'variety', 'processing', 'roast'].map((field) =>
          api.request('PATCH', `/custom-coffees/${id}`, {
            cookie: alice.cookie,
            body: { [field]: `value${field}` },
          }),
        ),
      );
      assert.deepStrictEqual([...new Set(responses.map(({ status }) => status))], [200]);
      const { searchText } = await prisma.coffee.findUniqueOrThrow({ where: { id } });
      assert.strictEqual(
        searchText,
        ' race ground valueorigin valueregion valuefarm valuevariety valueprocessing valueroast',
      );
    });

    it('rolls back completely when an attribute or roaster does not exist', async () => {
      for (const invalid of [{ attributes: [{ attributeId: 'nope' }] }, { roasterId: 'nope' }]) {
        const response = await api.request('POST', '/custom-coffees', {
          cookie: alice.cookie,
          body: { name: `Orphan ${marker}`, format: 'GROUND', ...invalid },
        });
        assert.strictEqual(response.status, 404);
      }
      assert.strictEqual(await prisma.coffee.count({ where: { name: `Orphan ${marker}` } }), 0);
    });

    it('deletes the coffee for its owner', async () => {
      const { id } = await createCustom(alice, {
        name: 'Short-lived',
        format: 'GROUND',
        attributes: [{ attributeId: attributeIds.Bold }],
      });
      const path = `/custom-coffees/${id}`;
      const deleted = await api.request('DELETE', path, { cookie: alice.cookie });
      assert.strictEqual(deleted.status, 204);
      assert.strictEqual(deleted.body, undefined);
      assert.strictEqual((await api.request('GET', path, { cookie: alice.cookie })).status, 404);
      assert.strictEqual(await prisma.coffeeAttribute.count({ where: { coffeeId: id } }), 0);
    });
  });

  describe('PATCH /coffees/:id/review', () => {
    it('requires a format for VERIFIED, then publishes the coffee with attributes to search', async () => {
      const id = await submitCommunity(`Community ${marker}pub`);
      const isPublic = async () => (await search(`q=${marker}pub`)).body.total === 1;

      const missingFormat = await review(id, { reviewStatus: 'VERIFIED' });
      assert.strictEqual(missingFormat.status, 400);
      assert.match(missingFormat.body.message, /format is required/);
      const row = await prisma.coffee.findUniqueOrThrow({ where: { id } });
      assert.strictEqual(row.reviewStatus, CoffeeReviewStatus.DRAFT);
      assert.strictEqual(row.reviewedAt, null);

      // An unknown attribute rolls back the status change made in the same request.
      const unknown = await review(id, {
        reviewStatus: 'VERIFIED',
        format: 'WHOLE_BEAN',
        attributes: [{ attributeId: 'nope' }],
      });
      assert.strictEqual(unknown.status, 404);
      assert.strictEqual(await isPublic(), false);

      const verified = await review(id, {
        reviewStatus: 'VERIFIED',
        format: 'WHOLE_BEAN',
        attributes: [{ attributeId: attributeIds.Jasmine, strength: 4.5 }],
      });
      assert.strictEqual(verified.status, 200);
      assert.strictEqual(verified.body.format, 'WHOLE_BEAN');
      assert.deepStrictEqual(
        verified.body.attributes.map(({ name, strength }) => [name, strength]),
        [['Jasmine', 4.5]],
      );
      assert.strictEqual(await isPublic(), true);
      assert.strictEqual((await search(`q=jasmine%20${marker}pub`)).body.total, 1);

      // Omitting format and attributes later keeps both; rejecting hides the coffee again.
      const rejected = await review(id, { reviewStatus: 'REJECTED' });
      assert.strictEqual(rejected.status, 200);
      assert.strictEqual(rejected.body.format, 'WHOLE_BEAN');
      assert.strictEqual(rejected.body.attributes.length, 1);
      assert.strictEqual(await isPublic(), false);
      assert.strictEqual((await review(id, { reviewStatus: 'VERIFIED' })).status, 200);
      assert.strictEqual(await isPublic(), true);
    });

    it('allows rejecting without a format', async () => {
      const id = await submitCommunity(`Rejected ${marker}`);
      assert.strictEqual((await review(id, { reviewStatus: 'REJECTED' })).status, 200);
    });

    it('still rejects USER_CUSTOM coffees (400) and non-admins (403)', async () => {
      const body = { reviewStatus: 'VERIFIED', format: 'INSTANT', attributes: [] };
      const custom = await review(bobCustomId, body);
      assert.strictEqual(custom.status, 400);
      assert.match(custom.body.message, /USER_CUSTOM/);
      assert.strictEqual((await review(bobCustomId, body, bob)).status, 403);

      const row = await prisma.coffee.findUniqueOrThrow({
        where: { id: bobCustomId },
        include: { coffeeAttributes: true },
      });
      assert.strictEqual(row.reviewStatus, CoffeeReviewStatus.DRAFT);
      assert.strictEqual(row.coffeeAttributes.length, 1);
    });
  });
});
