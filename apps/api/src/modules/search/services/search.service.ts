import { Injectable } from '@nestjs/common';
import { CoffeeSource, normalizeSearchText, Prisma } from '@brewquest/db';
import type { Paginated } from '../../../common/dto/pagination.dto';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  coffeeWithAttributesSelect,
  ownCustomCoffeeWhere,
  publicCoffeeWhere,
  toCoffeeWithAttributes,
  type CoffeeWithAttributesRow,
} from '../../coffees/coffee-queries';
import type { SearchCoffeesQueryDto } from '../dto/search-coffees-query.dto';

interface RankableCoffee {
  id: string;
  name: string;
  roaster: { name: string } | null;
}

/** Lower is better: name starts with the query, words in name, words in name + roaster, rest. */
export function rankCoffeeMatch(coffee: RankableCoffee, words: string[]): number {
  const name = ` ${normalizeSearchText(coffee.name)}`;
  if (name.startsWith(` ${words.join(' ')}`)) return 0;

  const hasAllWords = (text: string) => words.every((word) => text.includes(` ${word}`));
  if (hasAllWords(name)) return 1;
  if (hasAllWords(`${name} ${normalizeSearchText(coffee.roaster?.name ?? '')}`)) return 2;
  return 3;
}

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async searchCatalog(query: SearchCoffeesQueryDto) {
    const { rows, ...page } = await this.search(query, publicCoffeeWhere);
    return { ...page, items: rows.map(toCoffeeWithAttributes) };
  }

  /** `userId` must come from the session. */
  async searchPicker(query: SearchCoffeesQueryDto, userId: string) {
    const { rows, ...page } = await this.search(query, {
      OR: [publicCoffeeWhere, ownCustomCoffeeWhere(userId)],
    });
    return {
      ...page,
      items: rows.map((row) => ({
        ...toCoffeeWithAttributes(row),
        // The visibility rule above only ever lets the user's own custom coffees through.
        isMine: row.source === CoffeeSource.USER_CUSTOM,
      })),
    };
  }

  private async search(
    query: SearchCoffeesQueryDto,
    visibility: Prisma.CoffeeWhereInput,
  ): Promise<Omit<Paginated<unknown>, 'items'> & { rows: CoffeeWithAttributesRow[] }> {
    const { page, limit } = query;
    const words = normalizeSearchText(query.q ?? '')
      .split(' ')
      .filter(Boolean);

    // Text without any letters or digits ("!!!") matches nothing, unlike an empty search box.
    if (query.q?.trim() && words.length === 0) {
      return { rows: [], page, limit, total: 0 };
    }

    // Visibility is a separate AND operand, so no filter can override or widen it.
    const where: Prisma.CoffeeWhereInput = {
      AND: [
        visibility,
        ...words.map((word) => ({ searchText: { contains: ` ${word}` } })),
        ...(query.roasterId ? [{ roasterId: query.roasterId }] : []),
        ...(query.format ? [{ format: { in: query.format } }] : []),
        ...(query.attributeId ?? []).map((attributeId) => ({
          coffeeAttributes: { some: { attributeId } },
        })),
        ...(query.category
          ? [{ coffeeAttributes: { some: { attribute: { category: query.category } } } }]
          : []),
      ],
    };
    const skip = (page - 1) * limit;
    const sort = words.length === 0 && query.sort === 'relevance' ? 'name' : query.sort;

    if (words.length > 0 && (sort ?? 'relevance') === 'relevance') {
      // Ranked in memory from ids and names only. Fine for thousands of matches; move the ranking
      // into SQL if the catalog approaches ~10,000 coffees.
      const matches = await this.prisma.client.coffee.findMany({
        where,
        select: { id: true, name: true, roaster: { select: { name: true } } },
      });
      const ids = matches
        .map((coffee) => ({ ...coffee, rank: rankCoffeeMatch(coffee, words) }))
        .sort(
          (a, b) => a.rank - b.rank || a.name.localeCompare(b.name, 'en') || (a.id < b.id ? -1 : 1),
        )
        .slice(skip, skip + limit)
        .map(({ id }) => id);

      // `where` is applied again so a coffee hidden between the two queries is not returned.
      const rows = await this.prisma.client.coffee.findMany({
        where: { AND: [where, { id: { in: ids } }] },
        select: coffeeWithAttributesSelect,
      });
      rows.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
      return { rows, page, limit, total: matches.length };
    }

    const [rows, total] = await this.prisma.client.$transaction([
      this.prisma.client.coffee.findMany({
        where,
        select: coffeeWithAttributesSelect,
        orderBy:
          sort === 'newest'
            ? [{ createdAt: 'desc' }, { id: 'desc' }]
            : [{ name: 'asc' }, { id: 'asc' }],
        skip,
        take: limit,
      }),
      this.prisma.client.coffee.count({ where }),
    ]);
    return { rows, page, limit, total };
  }
}
