import { CoffeeReviewStatus, CoffeeSource, Prisma } from '@brewquest/db';

export const publicCoffeeAttributeSelect = {
  coffeeId: true,
  attributeId: true,
  strength: true,
  createdAt: true,
  attribute: {
    select: {
      id: true,
      name: true,
      category: true,
      description: true,
    },
  },
} as const;

export const publicCoffeeSelect = {
  id: true,
  name: true,
  format: true,
  roasterId: true,
  roaster: {
    select: {
      id: true,
      name: true,
    },
  },
  origin: true,
  region: true,
  farm: true,
  altitude: true,
  variety: true,
  processing: true,
  roast: true,
  source: true,
  createdAt: true,
  updatedAt: true,
} as const;

/**
 * Coffees eligible for public discovery: reviewed, shared-catalog records only.
 * - reviewStatus VERIFIED: DRAFT / PENDING_REVIEW are unreviewed, REJECTED was declined, and
 *   MERGED is a duplicate whose canonical record is listed instead.
 * - source OFFICIAL or COMMUNITY: USER_CUSTOM coffees are personal entries, not catalog records.
 */
export const publicCoffeeWhere = {
  reviewStatus: CoffeeReviewStatus.VERIFIED,
  source: { in: [CoffeeSource.OFFICIAL, CoffeeSource.COMMUNITY] },
} satisfies Prisma.CoffeeWhereInput;

/**
 * A user's own private coffees; submittedByUserId is the owner. `userId` must come from the
 * session. There is no admin exception: custom coffees are visible to their owner only.
 */
export const ownCustomCoffeeWhere = (userId: string) =>
  ({
    source: CoffeeSource.USER_CUSTOM,
    submittedByUserId: userId,
  }) satisfies Prisma.CoffeeWhereInput;

/** Coffees a user can pick and log: the public catalog plus their own custom coffees. */
export const catalogOrOwnCustomCoffeeWhere = (userId: string) =>
  ({
    OR: [publicCoffeeWhere, ownCustomCoffeeWhere(userId)],
  }) satisfies Prisma.CoffeeWhereInput;

/** Safe coffee projection plus its attributes. Shape it with `toCoffeeWithAttributes`. */
export const coffeeWithAttributesSelect = {
  ...publicCoffeeSelect,
  coffeeAttributes: {
    select: {
      strength: true,
      attribute: { select: { id: true, name: true, category: true } },
    },
    orderBy: [{ attribute: { category: 'asc' } }, { attribute: { name: 'asc' } }],
  },
} satisfies Prisma.CoffeeSelect;

export type CoffeeWithAttributesRow = Prisma.CoffeeGetPayload<{
  select: typeof coffeeWithAttributesSelect;
}>;

/** Flattens the join rows into `attributes: [{ id, name, category, strength }]`. */
export function toCoffeeWithAttributes({ coffeeAttributes, ...coffee }: CoffeeWithAttributesRow) {
  return {
    ...coffee,
    attributes: coffeeAttributes.map(({ attribute, strength }) => ({ ...attribute, strength })),
  };
}
