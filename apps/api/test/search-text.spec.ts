import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  buildCoffeeSearchText,
  CoffeeFormat,
  normalizeSearchText,
  refreshCoffeeSearchText,
  type CoffeeSearchTextSource,
} from '@brewquest/db';

const coffee = (overrides: Partial<CoffeeSearchTextSource> = {}): CoffeeSearchTextSource => ({
  name: 'Nescafé Gold',
  format: CoffeeFormat.INSTANT,
  origin: 'Multi-Origin Blend',
  region: null,
  farm: null,
  variety: null,
  processing: null,
  roast: 'Medium-Dark',
  roaster: { name: 'Nescafé' },
  coffeeAttributes: [{ attribute: { name: 'Full-Bodied' } }],
  ...overrides,
});

describe('normalizeSearchText', () => {
  for (const [input, expected] of [
    ['Nescafé', 'nescafe'],
    ['NESCAFE\u0301', 'nescafe'], // decomposed accent
    ['  Roast & Ground — Black  ', 'roast ground black'],
    ['S.795', 's 795'],
    ['100% _arabica_ \\', '100 arabica'], // LIKE wildcards and escape character removed
    ['हिन्दी कॉफ़ी', 'हिन्दी कॉफ़ी'.normalize('NFD')], // vowel signs are kept
    ['!!!', ''],
  ]) {
    it(`${JSON.stringify(input)} -> ${JSON.stringify(expected)}`, () => {
      assert.strictEqual(normalizeSearchText(input), expected);
    });
  }
});

describe('buildCoffeeSearchText', () => {
  it('includes every searchable field, starting with a space', () => {
    assert.strictEqual(
      buildCoffeeSearchText(coffee()),
      ' nescafe gold nescafe instant multi origin blend medium dark full bodied',
    );
  });

  it('supports word-prefix matching: "berry" is not found in "Peaberry"', () => {
    const text = buildCoffeeSearchText(coffee({ variety: 'Kent, Peaberry' }));
    assert.ok(text.includes(' peaberry'));
    assert.ok(!text.includes(' berry'));
  });

  it('handles coffees without roaster, format or attributes', () => {
    const text = buildCoffeeSearchText(
      coffee({ roaster: null, format: null, coffeeAttributes: [], origin: null, roast: null }),
    );
    assert.strictEqual(text, ' nescafe gold');
  });
});

describe('refreshCoffeeSearchText', () => {
  const refresh = async (row: object | null) => {
    const updates: unknown[] = [];
    await refreshCoffeeSearchText(
      {
        coffee: {
          findUnique: async () => row,
          update: async (args: unknown) => updates.push(args),
        },
      } as never,
      'c-1',
    );
    return updates;
  };

  it('writes only when the text changed, and ignores missing coffees', async () => {
    const source = coffee();
    const current = buildCoffeeSearchText(source);
    assert.deepStrictEqual(await refresh({ ...source, searchText: 'stale' }), [
      { where: { id: 'c-1' }, data: { searchText: current }, select: { id: true } },
    ]);
    assert.deepStrictEqual(await refresh({ ...source, searchText: current }), []);
    assert.deepStrictEqual(await refresh(null), []);
  });
});
