import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CoffeeFormat,
  CoffeeReviewStatus,
  CoffeeSource,
  Prisma,
  refreshCoffeeSearchText,
} from '@brewquest/db';
import type { Paginated, PaginationDto } from '../../../common/dto/pagination.dto';
import { lockUserRow } from '../../../prisma/lock-user-row';
import { PrismaService } from '../../../prisma/prisma.service';
import { CoffeeDnaService } from '../../coffee-dna/services/coffee-dna.service';
import { replaceCoffeeAttributes } from '../coffee-attributes';
import {
  coffeeWithAttributesSelect,
  ownCustomCoffeeWhere,
  toCoffeeWithAttributes,
} from '../coffee-queries';
import type { CreateCustomCoffeeDto } from '../dto/create-custom-coffee.dto';
import type { UpdateCustomCoffeeDto } from '../dto/update-custom-coffee.dto';

export type CoffeeWithAttributes = ReturnType<typeof toCoffeeWithAttributes>;

const OPTIONAL_TEXT_FIELDS = [
  'origin',
  'region',
  'farm',
  'altitude',
  'variety',
  'processing',
  'roast',
] as const;

type EditableCoffeeData = {
  format?: CoffeeFormat;
  roasterId?: string | null;
} & Partial<Record<(typeof OPTIONAL_TEXT_FIELDS)[number], string | null>>;

/**
 * Private coffees a user adds for themselves. Every query is scoped to the owner, so another
 * user's coffee (including for admins) is indistinguishable from a missing one.
 */
@Injectable()
export class CustomCoffeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly coffeeDna: CoffeeDnaService,
  ) {}

  async findAll(
    userId: string,
    { page, limit }: PaginationDto,
  ): Promise<Paginated<CoffeeWithAttributes>> {
    const where = ownCustomCoffeeWhere(userId);
    const [rows, total] = await this.prisma.client.$transaction([
      this.prisma.client.coffee.findMany({
        where,
        select: coffeeWithAttributesSelect,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.client.coffee.count({ where }),
    ]);

    return { items: rows.map(toCoffeeWithAttributes), page, limit, total };
  }

  async findOne(id: string, userId: string): Promise<CoffeeWithAttributes> {
    const coffee = await this.prisma.client.coffee.findFirst({
      where: { id, ...ownCustomCoffeeWhere(userId) },
      select: coffeeWithAttributesSelect,
    });

    if (!coffee) {
      throw this.notFound(id);
    }

    return toCoffeeWithAttributes(coffee);
  }

  async create(dto: CreateCustomCoffeeDto, userId: string): Promise<CoffeeWithAttributes> {
    return this.prisma.client.$transaction(async (tx) => {
      const { id } = await tx.coffee.create({
        data: {
          ...(await this.toEditableData(tx, dto)),
          name: this.requireName(dto.name),
          source: CoffeeSource.USER_CUSTOM,
          reviewStatus: CoffeeReviewStatus.DRAFT,
          submittedByUserId: userId,
        },
        select: { id: true },
      });
      return this.finishWrite(tx, id, dto);
    });
  }

  async update(
    id: string,
    dto: UpdateCustomCoffeeDto,
    userId: string,
  ): Promise<CoffeeWithAttributes> {
    return this.prisma.client.$transaction(async (tx) => {
      await lockUserRow(tx, userId);
      // Ownership is part of the write itself, and the row lock it takes serializes concurrent
      // edits of the same coffee. updatedAt is explicit so attribute-only edits also lock.
      const { count } = await tx.coffee.updateMany({
        where: { id, ...ownCustomCoffeeWhere(userId) },
        data: { updatedAt: new Date() },
      });
      if (count === 0) {
        throw this.notFound(id);
      }

      await tx.coffee.update({
        where: { id },
        data: {
          ...(await this.toEditableData(tx, dto)),
          ...(dto.name !== undefined ? { name: this.requireName(dto.name) } : {}),
        },
        select: { id: true },
      });
      const coffee = await this.finishWrite(tx, id, dto);
      // Past logs of this coffee now say something else about the owner's taste.
      if (dto.format !== undefined || dto.attributes !== undefined) {
        await this.coffeeDna.recalculate(tx, userId);
      }
      return coffee;
    });
  }

  async remove(id: string, userId: string): Promise<void> {
    await this.prisma.client.$transaction(async (tx) => {
      const where = { id, ...ownCustomCoffeeWhere(userId) };
      if ((await tx.coffee.count({ where })) === 0) {
        throw this.notFound(id);
      }
      // The lock makes a brew log that is being created right now either finish first, and be
      // counted here, or fail because the coffee is gone.
      await tx.$queryRaw`SELECT "id" FROM "coffee" WHERE "id" = ${id} FOR UPDATE`;
      if ((await tx.brewLog.count({ where: { coffeeId: id } })) > 0) {
        throw new ConflictException(
          'This coffee has brew logs. Delete them before deleting the coffee.',
        );
      }
      await tx.coffee.deleteMany({ where });
    });
  }

  /** Maps provided optional fields; blank or null clears a field, omitted leaves it unchanged. */
  private async toEditableData(
    tx: Prisma.TransactionClient,
    dto: CreateCustomCoffeeDto | UpdateCustomCoffeeDto,
  ): Promise<EditableCoffeeData> {
    if (dto.roasterId) {
      const roaster = await tx.roaster.findUnique({
        where: { id: dto.roasterId },
        select: { id: true },
      });
      if (!roaster) {
        throw new NotFoundException(`Roaster with ID '${dto.roasterId}' not found`);
      }
    }

    const data: EditableCoffeeData = {};
    if (dto.format !== undefined) data.format = dto.format;
    if (dto.roasterId !== undefined) data.roasterId = dto.roasterId || null;
    for (const field of OPTIONAL_TEXT_FIELDS) {
      const value = dto[field];
      if (value !== undefined) data[field] = value?.trim() || null;
    }
    return data;
  }

  private async finishWrite(
    tx: Prisma.TransactionClient,
    id: string,
    dto: CreateCustomCoffeeDto | UpdateCustomCoffeeDto,
  ): Promise<CoffeeWithAttributes> {
    if (dto.attributes) {
      await replaceCoffeeAttributes(tx, id, dto.attributes);
    }
    await refreshCoffeeSearchText(tx, id);

    return toCoffeeWithAttributes(
      await tx.coffee.findUniqueOrThrow({ where: { id }, select: coffeeWithAttributesSelect }),
    );
  }

  private requireName(name: string | null): string {
    const trimmed = name?.trim();
    if (!trimmed) {
      throw new BadRequestException('Coffee name cannot be empty');
    }
    return trimmed;
  }

  private notFound(id: string) {
    return new NotFoundException(`Custom coffee with ID '${id}' not found`);
  }
}
