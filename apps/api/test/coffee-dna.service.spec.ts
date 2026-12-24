import { describe, it } from 'node:test';
import assert from 'node:assert';
import { CoffeeDnaService } from '../dist/modules/coffee-dna/services/coffee-dna.service.js';
import { ENGINE_VERSION } from '../dist/modules/coffee-dna/coffee-dna.engine.js';
import type { PrismaService } from '../dist/prisma/prisma.service.js';

type DnaRow = Record<string, unknown> & { userId: string };

/** One user's rows in memory, with the column defaults from schema.prisma. */
function createService(stored: Partial<DnaRow> | null) {
  const defaults = {
    likedAttributeIds: [],
    dislikedAttributeIds: [],
    onboardedAt: null,
    engineVersion: 0,
    evidence: {},
    logCount: 0,
    totalWeight: 0,
    instantWeight: 0,
    favoriteMethod: null,
  };
  const user = {
    experienceTier: 'BEGINNER',
    coffeeDna: stored && ({ userId: 'u1', ...defaults, ...stored } as DnaRow),
  };
  const attributes = ['berry', 'bold', 'citrus'].map((id) => ({
    id,
    name: id,
    category: 'FLAVOR',
    intensity: null,
  }));
  const client = {
    user: {
      findUniqueOrThrow: async () => user,
      update: async ({ data }: { data: { experienceTier: string } }) => Object.assign(user, data),
    },
    userCoffeeDna: {
      findUnique: async () => user.coffeeDna,
      upsert: async ({ update, create }: { update: object; create: DnaRow }) => {
        user.coffeeDna = user.coffeeDna
          ? { ...user.coffeeDna, ...update }
          : { ...defaults, ...create };
      },
    },
    attribute: {
      findMany: async (args: { where?: { id: { in: string[] } } }) =>
        attributes.filter(({ id }) => args.where?.id.in.includes(id) ?? true),
    },
    brewLog: { findMany: async () => [] },
    coffee: { findMany: async () => [] },
    $queryRaw: async () => [{ id: 'u1' }],
    $transaction: async (run: (tx: unknown) => Promise<unknown>) => run(client),
  };
  return new CoffeeDnaService({ client } as unknown as PrismaService);
}

const answersOf = (dna: { likedAttributeIds: string[]; dislikedAttributeIds: string[] }) => [
  dna.likedAttributeIds,
  dna.dislikedAttributeIds,
];

describe('CoffeeDnaService saved preferences', () => {
  it('returns the stored likes and dislikes', async () => {
    const service = createService({
      engineVersion: ENGINE_VERSION,
      likedAttributeIds: ['berry', 'citrus'],
      dislikedAttributeIds: ['bold'],
    });
    assert.deepStrictEqual(answersOf(await service.getDna('u1')), [['berry', 'citrus'], ['bold']]);
  });

  it('returns empty lists for a user who never answered', async () => {
    assert.deepStrictEqual(answersOf(await createService(null).getDna('u1')), [[], []]);
  });

  it('keeps the answers when an outdated snapshot is rebuilt', async () => {
    const service = createService({ engineVersion: 0, likedAttributeIds: ['berry'] });
    assert.deepStrictEqual(answersOf(await service.getDna('u1')), [['berry'], []]);
  });

  it('returns the new answers from an update and from the next read', async () => {
    const service = createService({
      engineVersion: ENGINE_VERSION,
      likedAttributeIds: ['bold'],
    });
    const updated = await service.updatePreferences('u1', {
      experienceTier: 'EXPLORER',
      likedAttributeIds: ['citrus'],
      dislikedAttributeIds: ['bold'],
    });
    assert.deepStrictEqual(answersOf(updated), [['citrus'], ['bold']]);
    assert.deepStrictEqual(await service.getDna('u1'), updated);
  });
});
