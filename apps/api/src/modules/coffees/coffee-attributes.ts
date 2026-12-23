import { NotFoundException } from '@nestjs/common';
import type { Prisma } from '@brewquest/db';
import type { CoffeeAttributeInputDto } from './dto/coffee-attribute-input.dto';

/** Replaces all attributes of a coffee. The caller must have authorized access to the coffee. */
export async function replaceCoffeeAttributes(
  tx: Prisma.TransactionClient,
  coffeeId: string,
  attributes: CoffeeAttributeInputDto[],
): Promise<void> {
  const ids = attributes.map(({ attributeId }) => attributeId);
  const found = await tx.attribute.findMany({ where: { id: { in: ids } }, select: { id: true } });
  const missing = ids.find((id) => !found.some((attribute) => attribute.id === id));
  if (missing !== undefined) {
    throw new NotFoundException(`Attribute with ID '${missing}' not found`);
  }

  await tx.coffeeAttribute.deleteMany({ where: { coffeeId } });
  await tx.coffeeAttribute.createMany({
    data: attributes.map(({ attributeId, strength }) => ({
      coffeeId,
      attributeId,
      strength: strength ?? null,
    })),
  });
}
