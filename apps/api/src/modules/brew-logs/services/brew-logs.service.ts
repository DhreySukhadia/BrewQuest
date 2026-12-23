import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@brewquest/db';
import type { Paginated } from '../../../common/dto/pagination.dto';
import { lockUserRow } from '../../../prisma/lock-user-row';
import { PrismaService } from '../../../prisma/prisma.service';
import { CoffeeDnaService } from '../../coffee-dna/services/coffee-dna.service';
import { catalogOrOwnCustomCoffeeWhere } from '../../coffees/coffee-queries';
import { PassportService, type PassportUnlocks } from '../../passport/services/passport.service';
import type { BrewLogsQueryDto } from '../dto/brew-logs-query.dto';
import type { BrewLogDetailsDto, CreateBrewLogDto } from '../dto/create-brew-log.dto';
import type { UpdateBrewLogDto } from '../dto/update-brew-log.dto';

export const brewLogSelect = {
  id: true,
  brewMethod: true,
  rating: true,
  brewedAt: true,
  tastingNotes: true,
  coffeeDoseGrams: true,
  waterAmountMl: true,
  waterTempCelsius: true,
  brewTimeSeconds: true,
  grindSize: true,
  createdAt: true,
  updatedAt: true,
  coffee: {
    select: {
      id: true,
      name: true,
      format: true,
      source: true,
      roaster: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.BrewLogSelect;

export type BrewLogView = Prisma.BrewLogGetPayload<{ select: typeof brewLogSelect }>;

export interface BrewLogWriteResult {
  brewLog: BrewLogView;
  unlocked: PassportUnlocks;
}

/**
 * A user's private brew journal. Every query is scoped to the owner, so another user's log
 * (including for admins) is indistinguishable from a missing one.
 */
@Injectable()
export class BrewLogsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passport: PassportService,
    private readonly coffeeDna: CoffeeDnaService,
  ) {}

  async findAll(
    userId: string,
    { coffeeId, brewMethod, page, limit }: BrewLogsQueryDto,
  ): Promise<Paginated<BrewLogView>> {
    const where: Prisma.BrewLogWhereInput = { userId, coffeeId, brewMethod };
    const [items, total] = await this.prisma.client.$transaction([
      this.prisma.client.brewLog.findMany({
        where,
        select: brewLogSelect,
        orderBy: [{ brewedAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.client.brewLog.count({ where }),
    ]);
    return { items, page, limit, total };
  }

  async findOne(id: string, userId: string): Promise<BrewLogView> {
    const brewLog = await this.prisma.client.brewLog.findFirst({
      where: { id, userId },
      select: brewLogSelect,
    });
    if (!brewLog) throw this.notFound(id);
    return brewLog;
  }

  async create(dto: CreateBrewLogDto, userId: string): Promise<BrewLogWriteResult> {
    return this.write(userId, async (tx) => {
      await this.requireLoggableCoffee(tx, dto.coffeeId, userId);
      const brewLog = await tx.brewLog.create({
        data: {
          ...toDetails(dto),
          userId,
          coffeeId: dto.coffeeId,
          brewMethod: dto.brewMethod,
          rating: dto.rating,
        },
        select: brewLogSelect,
      });
      const unlocked = await this.passport.syncAfterLogWrite(tx, userId, [dto.coffeeId]);
      return { brewLog, unlocked };
    });
  }

  async update(id: string, dto: UpdateBrewLogDto, userId: string): Promise<BrewLogWriteResult> {
    return this.write(userId, async (tx) => {
      const { coffeeId: previousCoffeeId } = await this.requireOwnLog(tx, id, userId);
      const coffeeId = dto.coffeeId ?? previousCoffeeId;
      // Only a newly chosen coffee has to be available: a log stays editable after its coffee
      // was withdrawn from the catalog.
      if (coffeeId !== previousCoffeeId) {
        await this.requireLoggableCoffee(tx, coffeeId, userId);
      }

      const brewLog = await tx.brewLog.update({
        where: { id },
        data: { ...toDetails(dto), coffeeId, brewMethod: dto.brewMethod, rating: dto.rating },
        select: brewLogSelect,
      });
      const unlocked = await this.passport.syncAfterLogWrite(tx, userId, [
        previousCoffeeId,
        coffeeId,
      ]);
      return { brewLog, unlocked };
    });
  }

  async remove(id: string, userId: string): Promise<void> {
    await this.write(userId, async (tx) => {
      const { coffeeId } = await this.requireOwnLog(tx, id, userId);
      await tx.brewLog.delete({ where: { id }, select: { id: true } });
      await this.passport.syncAfterLogWrite(tx, userId, [coffeeId]);
    });
  }

  /**
   * Runs a log write with its passport and Coffee DNA updates as one transaction, one at a time
   * per user.
   */
  private async write<T>(
    userId: string,
    run: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.prisma.client.$transaction(async (tx) => {
        await lockUserRow(tx, userId);
        const result = await run(tx);
        await this.coffeeDna.recalculate(tx, userId);
        return result;
      });
    } catch (error) {
      // The coffee was deleted between the availability check and the insert.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new NotFoundException('Coffee not found');
      }
      throw error;
    }
  }

  private async requireLoggableCoffee(
    tx: Prisma.TransactionClient,
    coffeeId: string,
    userId: string,
  ): Promise<void> {
    const coffee = await tx.coffee.findFirst({
      where: { AND: [{ id: coffeeId }, catalogOrOwnCustomCoffeeWhere(userId)] },
      select: { id: true },
    });
    // The same 404 for hidden and missing coffees, so private ones are not disclosed.
    if (!coffee) throw new NotFoundException(`Coffee with ID '${coffeeId}' not found`);
  }

  private async requireOwnLog(tx: Prisma.TransactionClient, id: string, userId: string) {
    const brewLog = await tx.brewLog.findFirst({
      where: { id, userId },
      select: { coffeeId: true },
    });
    if (!brewLog) throw this.notFound(id);
    return brewLog;
  }

  private notFound(id: string) {
    return new NotFoundException(`Brew log with ID '${id}' not found`);
  }
}

/** Maps optional fields: undefined leaves a field unchanged, null or blank text clears it. */
function toDetails(dto: BrewLogDetailsDto) {
  const text = (value: string | null | undefined) =>
    value === undefined ? undefined : value?.trim() || null;
  return {
    brewedAt: dto.brewedAt === undefined ? undefined : new Date(dto.brewedAt),
    tastingNotes: text(dto.tastingNotes),
    coffeeDoseGrams: dto.coffeeDoseGrams,
    waterAmountMl: dto.waterAmountMl,
    waterTempCelsius: dto.waterTempCelsius,
    brewTimeSeconds: dto.brewTimeSeconds,
    grindSize: text(dto.grindSize),
  };
}
