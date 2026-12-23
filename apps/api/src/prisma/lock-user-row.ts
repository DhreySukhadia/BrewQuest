import type { Prisma } from '@brewquest/db';

/**
 * Locks a user's row until the transaction ends, so writes that recompute the user's passport or
 * Coffee DNA run one after another and each sees the previous ones. Take it before any other
 * lock. NO KEY UPDATE does not block sign-ins or other inserts that only reference the user.
 */
export async function lockUserRow(tx: Prisma.TransactionClient, userId: string): Promise<void> {
  await tx.$queryRaw`SELECT "id" FROM "user" WHERE "id" = ${userId} FOR NO KEY UPDATE`;
}
