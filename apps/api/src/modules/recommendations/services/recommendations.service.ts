import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CoffeeDnaService } from '../../coffee-dna/services/coffee-dna.service';
import {
  coffeeWithAttributesSelect,
  publicCoffeeWhere,
  toCoffeeWithAttributes,
} from '../../coffees/coffee-queries';
import { recommend } from '../recommendations.engine';

@Injectable()
export class RecommendationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly coffeeDna: CoffeeDnaService,
  ) {}

  async getRecommendations(userId: string, limit: number) {
    const [profile, coffees, ratings] = await Promise.all([
      this.coffeeDna.getProfile(userId),
      // The whole catalog is ranked in memory. Narrow it down in SQL near 10,000 coffees.
      this.prisma.client.coffee.findMany({
        where: { AND: [publicCoffeeWhere, { coffeeAttributes: { some: {} } }] },
        select: coffeeWithAttributesSelect,
      }),
      this.prisma.client.brewLog.groupBy({
        by: ['coffeeId'],
        where: { userId },
        _avg: { rating: true },
        _count: true,
      }),
    ]);

    return recommend({
      profile,
      coffees: coffees.map(toCoffeeWithAttributes),
      ratings: new Map(
        ratings.map(({ coffeeId, _avg, _count }) => [
          coffeeId,
          { average: _avg.rating ?? 0, logs: _count },
        ]),
      ),
      limit,
    });
  }
}
