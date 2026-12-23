import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CoffeeSource, Prisma } from '@brewquest/db';
import { lockUserRow } from '../../../prisma/lock-user-row';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  buildSnapshot,
  describeDna,
  ENGINE_VERSION,
  type DnaSnapshot,
  type TasteProfile,
} from '../coffee-dna.engine';
import type { UpdateCoffeePreferencesDto } from '../dto/update-coffee-preferences.dto';

export type CoffeeDnaView = ReturnType<typeof describeDna>;

@Injectable()
export class CoffeeDnaService {
  constructor(private readonly prisma: PrismaService) {}

  async getDna(userId: string): Promise<CoffeeDnaView> {
    return this.describe(await this.getProfile(userId));
  }

  /** The user's taste profile, rebuilt first if the snapshot is missing or outdated. */
  async getProfile(userId: string): Promise<TasteProfile> {
    return (
      (await this.readProfile(this.prisma.client, userId)) ??
      this.prisma.client.$transaction(async (tx) => {
        await lockUserRow(tx, userId);
        return this.recalculate(tx, userId);
      })
    );
  }

  async updatePreferences(userId: string, dto: UpdateCoffeePreferencesDto): Promise<CoffeeDnaView> {
    const { experienceTier, likedAttributeIds, dislikedAttributeIds } = dto;
    if (likedAttributeIds.some((id) => dislikedAttributeIds.includes(id))) {
      throw new BadRequestException('An attribute cannot be both liked and disliked');
    }

    const profile = await this.prisma.client.$transaction(async (tx) => {
      await lockUserRow(tx, userId);

      const ids = [...likedAttributeIds, ...dislikedAttributeIds];
      const found = await tx.attribute.findMany({
        where: { id: { in: ids } },
        select: { id: true },
      });
      const missing = ids.find((id) => !found.some((attribute) => attribute.id === id));
      if (missing !== undefined) {
        throw new NotFoundException(`Attribute with ID '${missing}' not found`);
      }

      await tx.user.update({
        where: { id: userId },
        data: { experienceTier },
        select: { id: true },
      });
      const stored = await tx.userCoffeeDna.findUnique({
        where: { userId },
        select: { onboardedAt: true },
      });
      const answers = {
        likedAttributeIds,
        dislikedAttributeIds,
        // The first time they answered; later edits keep it.
        onboardedAt: stored?.onboardedAt ?? new Date(),
      };
      await tx.userCoffeeDna.upsert({
        where: { userId },
        update: answers,
        create: { userId, ...answers },
        select: { userId: true },
      });
      return (await this.readProfile(tx, userId)) ?? this.recalculate(tx, userId);
    });
    return this.describe(profile);
  }

  /**
   * Rebuilds the snapshot from every log. Must run in the transaction that changed the logs or a
   * logged custom coffee, with the user row locked (see `lockUserRow`).
   */
  async recalculate(tx: Prisma.TransactionClient, userId: string): Promise<TasteProfile> {
    const logs = await tx.brewLog.findMany({
      where: { userId },
      select: { id: true, coffeeId: true, rating: true, brewedAt: true, brewMethod: true },
    });
    const coffees = await tx.coffee.findMany({
      where: { brewLogs: { some: { userId } } },
      select: {
        id: true,
        format: true,
        source: true,
        coffeeAttributes: {
          select: { attributeId: true, strength: true },
          orderBy: { attributeId: 'asc' },
        },
      },
    });
    const snapshot = {
      ...buildSnapshot(
        logs,
        coffees.map(({ id, format, source, coffeeAttributes }) => ({
          id,
          format,
          isCustom: source === CoffeeSource.USER_CUSTOM,
          attributes: coffeeAttributes.map(({ attributeId, strength }) => ({
            id: attributeId,
            strength,
          })),
        })),
      ),
      engineVersion: ENGINE_VERSION,
      computedAt: new Date(),
    };
    await tx.userCoffeeDna.upsert({
      where: { userId },
      update: snapshot,
      create: { userId, ...snapshot },
      select: { userId: true },
    });

    const profile = await this.readProfile(tx, userId);
    if (!profile) throw new Error('Coffee DNA is still outdated after a rebuild');
    return profile;
  }

  /** Returns null when the snapshot is missing or was built by another engine version. */
  private async readProfile(
    db: Prisma.TransactionClient,
    userId: string,
  ): Promise<TasteProfile | null> {
    // The persona is read from the database, not the session, so a change applies immediately.
    const { experienceTier, coffeeDna } = await db.user.findUniqueOrThrow({
      where: { id: userId },
      select: { experienceTier: true, coffeeDna: true },
    });
    if (coffeeDna?.engineVersion !== ENGINE_VERSION) return null;

    return {
      persona: experienceTier,
      likedAttributeIds: coffeeDna.likedAttributeIds,
      dislikedAttributeIds: coffeeDna.dislikedAttributeIds,
      onboardedAt: coffeeDna.onboardedAt,
      snapshot: {
        // Only `recalculate` writes this column.
        evidence: coffeeDna.evidence as DnaSnapshot['evidence'],
        logCount: coffeeDna.logCount,
        totalWeight: coffeeDna.totalWeight,
        instantWeight: coffeeDna.instantWeight,
        favoriteMethod: coffeeDna.favoriteMethod,
      },
    };
  }

  private async describe(profile: TasteProfile): Promise<CoffeeDnaView> {
    const attributes = await this.prisma.client.attribute.findMany({
      select: { id: true, name: true, category: true, intensity: true },
      orderBy: { id: 'asc' },
    });
    return describeDna(profile, attributes);
  }
}
