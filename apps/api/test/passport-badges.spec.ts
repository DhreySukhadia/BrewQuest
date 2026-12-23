import { describe, it } from 'node:test';
import assert from 'node:assert';
import { cardLevel, earnedBadgeCodes, PASSPORT_BADGES } from '../dist/modules/passport/badges.js';

const none = { logs: 0, cards: 0, roasters: 0, methods: 0, flavors: 0, instantCards: 0 };

describe('passport badges', () => {
  it('has the ten approved badges with codes that fit the column', () => {
    assert.deepStrictEqual(
      PASSPORT_BADGES.map(({ code, metric, target }) => `${code}:${metric}:${target}`),
      [
        'FIRST_CUP:logs:1',
        'COLLECTOR_5:cards:5',
        'COLLECTOR_10:cards:10',
        'ROASTERS_3:roasters:3',
        'ROASTERS_6:roasters:6',
        'METHODS_3:methods:3',
        'METHODS_6:methods:6',
        'FLAVORS_3:flavors:3',
        'FLAVORS_6:flavors:6',
        'INSTANT_3:instantCards:3',
      ],
    );
    assert.ok(PASSPORT_BADGES.every(({ code }) => code.length <= 40));
  });

  it('earns each badge exactly at its target, from its own count only', () => {
    assert.deepStrictEqual(earnedBadgeCodes(none), []);
    for (const { code, metric, target } of PASSPORT_BADGES) {
      const at = (value: number) => earnedBadgeCodes({ ...none, [metric]: value });
      assert.ok(!at(target - 1).includes(code), `${code} below target`);
      assert.ok(at(target).includes(code), `${code} at target`);
      const others = PASSPORT_BADGES.filter((badge) => badge.metric !== metric);
      assert.ok(others.every((badge) => !at(100).includes(badge.code)));
    }
  });
});

describe('cardLevel', () => {
  it('follows the approved thresholds', () => {
    assert.deepStrictEqual([1, 4, 5, 19, 20, 500].map(cardLevel), [
      'DISCOVERED',
      'DISCOVERED',
      'FAMILIAR',
      'FAMILIAR',
      'SIGNATURE',
      'SIGNATURE',
    ]);
  });
});
