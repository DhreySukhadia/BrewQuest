import { describe, it } from 'node:test';
import assert from 'node:assert';
import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { AttributeCategory, CoffeeFormat, CoffeeSource } from '@brewquest/db';
import { AuthGuard } from '../dist/common/guards/auth.guard.js';
import { ownCustomCoffeeWhere, publicCoffeeWhere } from '../dist/modules/coffees/coffee-queries.js';
import { SearchController } from '../dist/modules/search/controllers/search.controller.js';
import { SearchCoffeesQueryDto } from '../dist/modules/search/dto/search-coffees-query.dto.js';
import { rankCoffeeMatch, SearchService } from '../dist/modules/search/services/search.service.js';
import type { PrismaService } from '../dist/prisma/prisma.service.js';

interface FindManyArgs {
  where: { AND: Record<string, unknown>[] };
  orderBy?: unknown;
  skip?: number;
  take?: number;
}

function setup(rows: { id: string; name: string; source?: CoffeeSource }[] = []) {
  const calls: FindManyArgs[] = [];
  const full = rows.map((row) => ({
    source: CoffeeSource.OFFICIAL,
    roaster: null,
    coffeeAttributes: [],
    ...row,
  }));
  const client = {
    $transaction: (operations: Promise<unknown>[]) => Promise.all(operations),
    coffee: {
      findMany: async (args: FindManyArgs) => {
        calls.push(args);
        const last = args.where.AND.at(-1) as { id?: { in: string[] } };
        return last?.id ? full.filter((row) => last.id?.in.includes(row.id)) : full;
      },
      count: async () => full.length,
    },
  };
  return { service: new SearchService({ client } as unknown as PrismaService), calls };
}

const query = (values: Partial<SearchCoffeesQueryDto> = {}) =>
  Object.assign(new SearchCoffeesQueryDto(), values);

describe('SearchService visibility', () => {
  it('catalog search always applies publicCoffeeWhere as its own AND operand', async () => {
    const { service, calls } = setup([{ id: 'c-1', name: 'Berry' }]);
    const injected = { source: 'USER_CUSTOM', reviewStatus: 'DRAFT', OR: [{}], userId: 'u-1' };
    for (const values of [{}, { q: 'berry' }, injected, { q: 'berry', ...injected }]) {
      await service.searchCatalog(query(values as never));
    }
    const catalogQueries = calls.map(({ where }) =>
      'AND' in where.AND[0] ? (where.AND[0].AND as unknown[]) : where.AND,
    );
    assert.strictEqual(catalogQueries.length, 6); // relevance runs two queries
    for (const operands of catalogQueries) {
      assert.deepStrictEqual(operands[0], publicCoffeeWhere);
      const others = JSON.stringify(operands.slice(1));
      assert.ok(!/USER_CUSTOM|DRAFT|u-1/.test(others), others);
    }
  });

  it('picker adds only the given user custom coffees and marks them as isMine', async () => {
    const { service, calls } = setup([
      { id: 'c-1', name: 'Catalog' },
      { id: 'c-2', name: 'Mine', source: CoffeeSource.USER_CUSTOM },
    ]);
    const result = await service.searchPicker(query(), 'user-1');
    assert.deepStrictEqual(calls[0].where.AND[0], {
      OR: [publicCoffeeWhere, ownCustomCoffeeWhere('user-1')],
    });
    assert.deepStrictEqual(ownCustomCoffeeWhere('user-1'), {
      source: 'USER_CUSTOM',
      submittedByUserId: 'user-1',
    });
    assert.deepStrictEqual(
      result.items.map((item) => [item.id, item.isMine]),
      [
        ['c-1', false],
        ['c-2', true],
      ],
    );
  });

  it('only the picker is guarded; the public route takes no user', () => {
    const { searchCoffees, searchCoffeePicker } = SearchController.prototype;
    assert.strictEqual(Reflect.getMetadata(GUARDS_METADATA, searchCoffees), undefined);
    assert.strictEqual(searchCoffees.length, 1);
    assert.deepStrictEqual(Reflect.getMetadata(GUARDS_METADATA, searchCoffeePicker), [AuthGuard]);
  });
});

describe('SearchService query building', () => {
  it('normalizes the query and requires every word as a word prefix, plus every filter', async () => {
    const { service, calls } = setup();
    await service.searchCatalog(
      query({
        q: ' Nescafé  GOLD% ',
        roasterId: 'r-1',
        format: [CoffeeFormat.INSTANT, CoffeeFormat.GROUND],
        attributeId: ['a-1', 'a-2'],
        category: AttributeCategory.FLAVOR,
      }),
    );
    assert.deepStrictEqual(calls[0].where.AND.slice(1), [
      { searchText: { contains: ' nescafe' } },
      { searchText: { contains: ' gold' } },
      { roasterId: 'r-1' },
      { format: { in: ['INSTANT', 'GROUND'] } },
      { coffeeAttributes: { some: { attributeId: 'a-1' } } },
      { coffeeAttributes: { some: { attributeId: 'a-2' } } },
      { coffeeAttributes: { some: { attribute: { category: 'FLAVOR' } } } },
    ]);
  });

  it('returns nothing for a query without letters or digits, but browses for a blank one', async () => {
    const { service, calls } = setup([{ id: 'c-1', name: 'A' }]);
    assert.deepStrictEqual(await service.searchCatalog(query({ q: '%_!' })), {
      items: [],
      page: 1,
      limit: 20,
      total: 0,
    });
    assert.strictEqual(calls.length, 0);
    assert.strictEqual((await service.searchCatalog(query({ q: '   ' }))).total, 1);
  });

  it('uses stable orderings with an id tie-break', async () => {
    const { service, calls } = setup();
    await service.searchCatalog(query({ page: 3, limit: 5 }));
    await service.searchCatalog(query({ q: 'a', sort: 'newest' }));
    await service.searchCatalog(query({ sort: 'relevance' }));
    const byName = [{ name: 'asc' }, { id: 'asc' }];
    assert.deepStrictEqual(calls[0].orderBy, byName);
    assert.deepStrictEqual([calls[0].skip, calls[0].take], [10, 5]);
    assert.deepStrictEqual(calls[1].orderBy, [{ createdAt: 'desc' }, { id: 'desc' }]);
    assert.deepStrictEqual(calls[2].orderBy, byName, 'relevance without a query falls back');
  });

  it('pages through relevance results without gaps or repeats', async () => {
    const { service } = setup([
      { id: 'c-4', name: 'Coffee with gold notes' },
      { id: 'c-3', name: 'Gold B' },
      { id: 'c-2', name: 'Gold A' },
      { id: 'c-1', name: 'Gold A' },
    ]);
    const ids: string[] = [];
    for (const page of [1, 2, 3]) {
      const result = await service.searchCatalog(query({ q: 'gold', page, limit: 2 }));
      assert.strictEqual(result.total, 4);
      ids.push(...result.items.map(({ id }) => id));
    }
    assert.deepStrictEqual(ids, ['c-1', 'c-2', 'c-3', 'c-4']);
  });
});

describe('rankCoffeeMatch', () => {
  const rank = (name: string, roaster: string | null, words: string) =>
    rankCoffeeMatch(
      { id: 'x', name, roaster: roaster ? { name: roaster } : null },
      words.split(' '),
    );

  it('prefers name start, then name words, then roaster, then other fields', () => {
    assert.strictEqual(rank('Nescafé Gold', 'Nescafé', 'nescafe go'), 0);
    assert.strictEqual(rank('Nescafé Gold', 'Nescafé', 'gold nescafe'), 1);
    assert.strictEqual(rank('Attikan Estate', 'Blue Tokai', 'attikan blue'), 2);
    assert.strictEqual(rank('Attikan Estate', 'Blue Tokai', 'chocolate'), 3);
    assert.strictEqual(rank('Peaberry', null, 'berry'), 3);
  });
});
