import type { CoffeeFormat, Prisma } from '@prisma/client';

/** Words a coffee can be found by for each format. */
const FORMAT_WORDS: Record<CoffeeFormat, string> = {
  INSTANT: 'instant',
  WHOLE_BEAN: 'whole beans',
  GROUND: 'ground',
};

/**
 * Lowercases, removes accents and turns punctuation into single spaces, so "Nescafé" and
 * "nescafe" compare equal. Search queries and stored search text must both go through this.
 * The result never contains LIKE wildcards. Combining marks outside the Latin accent range are
 * kept, because scripts such as Devanagari need them.
 */
export function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ')
    .trim();
}

const coffeeSearchTextSelect = {
  name: true,
  format: true,
  origin: true,
  region: true,
  farm: true,
  variety: true,
  processing: true,
  roast: true,
  searchText: true,
  roaster: { select: { name: true } },
  coffeeAttributes: {
    select: { attribute: { select: { name: true } } },
    orderBy: { attribute: { name: 'asc' } },
  },
} satisfies Prisma.CoffeeSelect;

export type CoffeeSearchTextSource = Omit<
  Prisma.CoffeeGetPayload<{ select: typeof coffeeSearchTextSelect }>,
  'searchText'
>;

/**
 * Builds the text Coffee Search matches against. It starts with a space so every word, including
 * the first, can be matched from its beginning with `contains: ' word'` ("berry" finds "Berry"
 * but not "Peaberry").
 */
export function buildCoffeeSearchText(coffee: CoffeeSearchTextSource): string {
  const text = [
    coffee.name,
    coffee.roaster?.name,
    coffee.format && FORMAT_WORDS[coffee.format],
    coffee.origin,
    coffee.region,
    coffee.farm,
    coffee.variety,
    coffee.processing,
    coffee.roast,
    ...coffee.coffeeAttributes.map(({ attribute }) => attribute.name),
  ]
    .filter(Boolean)
    .join(' ');

  return ` ${normalizeSearchText(text)}`;
}

/**
 * Recomputes Coffee.searchText. Call it in the same transaction as any change to a coffee, its
 * attributes, or the name of its roaster or attributes.
 */
export async function refreshCoffeeSearchText(
  db: Pick<Prisma.TransactionClient, 'coffee'>,
  coffeeId: string,
): Promise<void> {
  const coffee = await db.coffee.findUnique({
    where: { id: coffeeId },
    select: coffeeSearchTextSelect,
  });
  if (!coffee) return;

  const searchText = buildCoffeeSearchText(coffee);
  if (searchText !== coffee.searchText) {
    await db.coffee.update({
      where: { id: coffeeId },
      data: { searchText },
      select: { id: true },
    });
  }
}
