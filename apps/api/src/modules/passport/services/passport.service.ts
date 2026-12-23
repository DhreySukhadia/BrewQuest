import { Injectable } from '@nestjs/common';
import { AttributeCategory, CoffeeFormat, CoffeeSource, Prisma } from '@brewquest/db';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  coffeeWithAttributesSelect,
  publicCoffeeWhere,
  toCoffeeWithAttributes,
} from '../../coffees/coffee-queries';
import {
  cardLevel,
  earnedBadgeCodes,
  PASSPORT_BADGES,
  type PassportBadgeCode,
  type PassportProgress,
} from '../badges';

const cardSelect = {
  brewCount: true,
  firstBrewedAt: true,
  lastBrewedAt: true,
  coffee: { select: coffeeWithAttributesSelect },
} satisfies Prisma.PassportEntrySelect;

type CardRow = Prisma.PassportEntryGetPayload<{ select: typeof cardSelect }>;

const toCard = ({ coffee, ...entry }: CardRow) => ({
  coffee: toCoffeeWithAttributes(coffee),
  level: cardLevel(entry.brewCount),
  ...entry,
});

export type PassportCard = ReturnType<typeof toCard>;

/** What a brew log write newly added to the passport. */
export interface PassportUnlocks {
  card: PassportCard | null;
  badges: { code: PassportBadgeCode; awardedAt: Date }[];
}

function toProgress(cards: CardRow[], logs: number, methods: number): PassportProgress {
  const roasters = new Set(cards.map(({ coffee }) => coffee.roasterId).filter(Boolean));
  const flavors = new Set(
    cards.flatMap(({ coffee }) =>
      coffee.coffeeAttributes
        .filter(({ attribute }) => attribute.category === AttributeCategory.FLAVOR)
        .map(({ attribute }) => attribute.id),
    ),
  );
  return {
    logs,
    cards: cards.length,
    roasters: roasters.size,
    methods,
    flavors: flavors.size,
    instantCards: cards.filter(({ coffee }) => coffee.format === CoffeeFormat.INSTANT).length,
  };
}

/** One stamp per roaster the user has a card from, e.g. "Nescafé, 1 of 2". */
function toRoasterStamps(cards: CardRow[], totals: Map<string | null, number>) {
  const stamps = new Map<string, { id: string; name: string; collected: number }>();
  for (const { roaster } of cards.map(({ coffee }) => coffee)) {
    if (!roaster) continue;
    const stamp = stamps.get(roaster.id) ?? { ...roaster, collected: 0 };
    stamp.collected += 1;
    stamps.set(roaster.id, stamp);
  }
  return [...stamps.values()]
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
    .map(({ id, name, collected }) => ({
      roaster: { id, name },
      collected,
      total: totals.get(id) ?? collected,
    }));
}

/**
 * The Coffee Passport is derived from brew logs. Cards and badges are always recomputed from
 * BrewLog rows, never incremented, so they can be rebuilt and cannot drift.
 */
@Injectable()
export class PassportService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Updates cards for the given coffees and all badges after a brew log write. Must run in the
   * transaction that wrote the log, with the user row locked (see BrewLogsService).
   */
  async syncAfterLogWrite(
    tx: Prisma.TransactionClient,
    userId: string,
    coffeeIds: string[],
  ): Promise<PassportUnlocks> {
    let newCardCoffeeId: string | null = null;
    for (const coffeeId of new Set(coffeeIds)) {
      if (await this.syncCard(tx, userId, coffeeId)) newCardCoffeeId = coffeeId;
    }

    const [cards, logs, methods, held] = [
      await tx.passportEntry.findMany({ where: { userId }, select: cardSelect }),
      await tx.brewLog.count({ where: { userId } }),
      await tx.brewLog.groupBy({ by: ['brewMethod'], where: { userId } }),
      await tx.passportBadge.findMany({ where: { userId }, select: { badgeCode: true } }),
    ];
    const earned = earnedBadgeCodes(toProgress(cards, logs, methods.length));
    const added = earned.filter((code) => !held.some(({ badgeCode }) => badgeCode === code));

    await tx.passportBadge.deleteMany({ where: { userId, badgeCode: { notIn: earned } } });
    const awardedAt = new Date();
    if (added.length > 0) {
      await tx.passportBadge.createMany({
        data: added.map((badgeCode) => ({ userId, badgeCode, awardedAt })),
      });
    }

    const newCard = cards.find(({ coffee }) => coffee.id === newCardCoffeeId);
    return {
      card: newCard ? toCard(newCard) : null,
      badges: added.map((code) => ({ code, awardedAt })),
    };
  }

  /** Recounts one card from the logs. Returns true when the card is new. */
  private async syncCard(tx: Prisma.TransactionClient, userId: string, coffeeId: string) {
    // Custom coffees never get a card. Catalog coffees can only be logged while they are public,
    // so a card survives if its coffee is later withdrawn from the catalog.
    const { _count, _min, _max } = await tx.brewLog.aggregate({
      where: { userId, coffeeId, coffee: { source: { not: CoffeeSource.USER_CUSTOM } } },
      _count: true,
      _min: { brewedAt: true },
      _max: { brewedAt: true },
    });
    const key = { userId, coffeeId };

    if (!_min.brewedAt || !_max.brewedAt) {
      await tx.passportEntry.deleteMany({ where: key });
      return false;
    }

    const data = { brewCount: _count, firstBrewedAt: _min.brewedAt, lastBrewedAt: _max.brewedAt };
    const { count } = await tx.passportEntry.updateMany({ where: key, data });
    if (count > 0) return false;
    await tx.passportEntry.create({ data: { ...key, ...data } });
    return true;
  }

  async getPassport(userId: string) {
    // Withdrawn coffees the user already collected still count, so collected never exceeds total.
    const collectable: Prisma.CoffeeWhereInput = {
      OR: [publicCoffeeWhere, { passportEntries: { some: { userId } } }],
    };
    // One snapshot, so cards, badges and totals always describe the same moment.
    const [cards, held, logs, methods, coffeesByRoaster] = await this.prisma.client.$transaction(
      [
        this.prisma.client.passportEntry.findMany({
          where: { userId },
          select: cardSelect,
          orderBy: [{ firstBrewedAt: 'desc' }, { coffeeId: 'asc' }],
        }),
        this.prisma.client.passportBadge.findMany({ where: { userId } }),
        this.prisma.client.brewLog.count({ where: { userId } }),
        this.prisma.client.brewLog.groupBy({
          by: ['brewMethod'],
          where: { userId },
          orderBy: { brewMethod: 'asc' },
        }),
        this.prisma.client.coffee.groupBy({
          by: ['roasterId'],
          where: collectable,
          orderBy: { roasterId: 'asc' },
          _count: { _all: true },
        }),
      ],
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );

    const totals = new Map(
      coffeesByRoaster.map(({ roasterId, _count }) => [
        roasterId,
        (_count as { _all: number })._all,
      ]),
    );
    const progress = toProgress(cards, logs, methods.length);

    return {
      summary: {
        collected: cards.length,
        total: [...totals.values()].reduce((sum, count) => sum + count, 0),
      },
      cards: cards.map(toCard),
      roasterStamps: toRoasterStamps(cards, totals),
      badges: PASSPORT_BADGES.map(({ code, metric, target }) => {
        // Badges are only awarded or revoked by log writes, so the stored row decides.
        const badge = held.find(({ badgeCode }) => badgeCode === code);
        return {
          code,
          earned: badge !== undefined,
          awardedAt: badge?.awardedAt ?? null,
          progress: badge ? target : Math.min(progress[metric], target),
          target,
        };
      }),
    };
  }
}
