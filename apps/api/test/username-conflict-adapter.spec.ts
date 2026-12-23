import { describe, it } from 'node:test';
import assert from 'node:assert';
import { Prisma } from '@brewquest/db';
import { GENERATED_USERNAME_SEED, prepareNewUser } from '../dist/lib/auth-user.js';
import { withUsernameConflictHandling } from '../dist/lib/username-conflict-adapter.js';

const uniqueViolation = (field: string) =>
  new Prisma.PrismaClientKnownRequestError('unique', {
    code: 'P2002',
    clientVersion: '5.22.0',
    meta: { target: [field] },
  });

/** An adapter whose first inserts fail with the given errors; both of its entry points count. */
function setup(errors: Error[]) {
  const inserts: Record<string, unknown>[] = [];
  const base = {
    create: async ({ data }: { data: Record<string, unknown> }) => {
      inserts.push(data);
      const error = errors.shift();
      if (error) throw error;
      return data;
    },
    transaction: (callback: (trx: unknown) => unknown) => callback(base),
  };
  const adapter = withUsernameConflictHandling((() => base) as never, async (username: string) =>
    inserts.some((row) => row.username === username),
  )({});
  return { adapter, inserts };
}

const free = async () => false;
const generated = () => prepareNewUser({ firstName: 'Ana' }, free);
const requested = () => prepareNewUser({ firstName: 'Ana', username: 'Ana' }, free);
const hasCode = (code: string) => (error: unknown) =>
  (error as { body?: { code?: string } }).body?.code === code;

describe('withUsernameConflictHandling', () => {
  it('marks only generated usernames', async () => {
    assert.strictEqual(((await generated()) as never)[GENERATED_USERNAME_SEED], 'Ana');
    assert.ok(!(GENERATED_USERNAME_SEED in (await requested())));
  });

  it('retries a generated username with a new one, also inside transaction()', async () => {
    for (const inTransaction of [false, true]) {
      const { adapter, inserts } = setup([uniqueViolation('username')]);
      const args = { model: 'user', data: await generated() };
      const user = inTransaction
        ? await adapter.transaction((trx) => trx.create(args))
        : await adapter.create(args);
      assert.strictEqual(inserts.length, 2);
      assert.strictEqual(inserts[0].username, 'ana');
      assert.match((user as { username: string }).username, /^ana\d{4}$/);
    }
  });

  it('reports a requested username as taken without retrying', async () => {
    const { adapter, inserts } = setup([uniqueViolation('username')]);
    await assert.rejects(
      adapter.create({ model: 'user', data: await requested() }),
      hasCode('USERNAME_IS_ALREADY_TAKEN'),
    );
    assert.strictEqual(inserts.length, 1);
  });

  it('gives up after 5 inserts', async () => {
    const { adapter, inserts } = setup(
      Array.from({ length: 9 }, () => uniqueViolation('username')),
    );
    await assert.rejects(adapter.create({ model: 'user', data: await generated() }), {
      code: 'P2002',
    });
    assert.strictEqual(inserts.length, 5);
  });

  it('passes other errors and other models through unchanged', async () => {
    for (const [model, error] of [
      ['user', uniqueViolation('email')],
      ['user', new Error('connection lost')],
      ['account', uniqueViolation('username')],
    ] as const) {
      const { adapter, inserts } = setup([error]);
      await assert.rejects(
        adapter.create({ model, data: await generated() }),
        (thrown: unknown) => thrown === error,
      );
      assert.strictEqual(inserts.length, 1);
    }
  });
});
