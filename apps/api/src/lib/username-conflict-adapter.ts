import type { BetterAuthOptions, DBAdapter, DBTransactionAdapter } from 'better-auth';
import { Prisma } from '@brewquest/db';
import { GENERATED_USERNAME_SEED, usernameTakenError } from './auth-user';
import { generateUniqueUsername, type IsUsernameTaken } from './username';

const MAX_INSERT_ATTEMPTS = 5;

function isUsernameConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002' &&
    Array.isArray(error.meta?.target) &&
    error.meta.target.includes('username')
  );
}

/**
 * Makes the database's unique constraint the final authority on usernames at signup.
 *
 * `prepareNewUser` can only check that a username is free before Better Auth inserts the user, so
 * simultaneous signups can pick the same one. When the insert then hits the constraint, a
 * generated username is replaced and the insert retried; a username the person requested is
 * reported as taken.
 *
 * The retry needs each insert to be its own statement. That holds while the Prisma adapter's
 * `transaction` option is off (the default): PostgreSQL rejects further statements in a
 * transaction after a failed insert.
 */
export function withUsernameConflictHandling(
  createAdapter: (options: BetterAuthOptions) => DBAdapter<BetterAuthOptions>,
  isTaken: IsUsernameTaken,
) {
  const wrapCreate = (
    create: DBTransactionAdapter<BetterAuthOptions>['create'],
  ): DBTransactionAdapter<BetterAuthOptions>['create'] =>
    async function createWithUsername(args) {
      if (args.model !== 'user') return create(args);

      const seed = (args.data as { [GENERATED_USERNAME_SEED]?: string })[GENERATED_USERNAME_SEED];
      let data = args.data;
      for (let attempt = 1; ; attempt++) {
        try {
          return await create({ ...args, data });
        } catch (error) {
          if (!isUsernameConflict(error)) throw error;
          if (seed === undefined) throw usernameTakenError();
          if (attempt === MAX_INSERT_ATTEMPTS) throw error;
          data = { ...data, username: await generateUniqueUsername(seed, isTaken) };
        }
      }
    };

  return (options: BetterAuthOptions): DBAdapter<BetterAuthOptions> => {
    const adapter = createAdapter(options);
    return {
      ...adapter,
      create: wrapCreate(adapter.create),
      // Better Auth runs signups through the adapter passed to this callback, even with
      // transactions off, so that one needs the same handling.
      transaction: (callback) =>
        adapter.transaction((trx) => callback({ ...trx, create: wrapCreate(trx.create) })),
    };
  };
}
