import { describe, it } from 'node:test';
import assert from 'node:assert';
import { betterAuth } from 'better-auth';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { auth } from '../dist/lib/auth.js';
import { assertCanStartSession } from '../dist/lib/auth-user.js';

describe('Better Auth configuration', () => {
  it('encrypts OAuth tokens and guards session creation', () => {
    assert.strictEqual(auth.options.account.encryptOAuthTokens, true);
    assert.strictEqual(typeof auth.options.databaseHooks.session.create.before, 'function');
  });
});

describe('assertCanStartSession', () => {
  it('allows ACTIVE users', () => {
    assert.doesNotThrow(() => assertCanStartSession({ status: 'ACTIVE' }));
  });

  for (const user of [{ status: 'SUSPENDED' }, { status: 'DELETED' }, null]) {
    it(`rejects ${user?.status ?? 'missing'} users with 403 ACCOUNT_NOT_ACTIVE`, () => {
      assert.throws(
        () => assertCanStartSession(user),
        (err: unknown) => {
          const { statusCode, body } = err as { statusCode: number; body: { code: string } };
          assert.strictEqual(statusCode, 403);
          assert.strictEqual(body.code, 'ACCOUNT_NOT_ACTIVE');
          return true;
        },
      );
    });
  }
});

describe('session creation by account status', () => {
  type Row = Record<string, unknown>;
  const db: Record<string, Row[]> = { user: [], account: [], session: [], verification: [] };
  // The real options and session hook; only the database and the Prisma-backed hooks are swapped.
  const memoryAuth = betterAuth({
    ...auth.options,
    database: memoryAdapter(db),
    databaseHooks: {
      session: { create: { before: auth.options.databaseHooks.session.create.before } },
    },
    logger: { disabled: true },
  });
  const credentials = { email: 'ana@example.com', password: 'password123' };
  const post = (path: string, body: Row) =>
    memoryAuth.handler(
      new Request(`http://localhost:3000/api/auth${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify(body),
      }),
    );

  it('signs in new and ACTIVE users but gives SUSPENDED and DELETED users no session', async () => {
    const signup = await post('/sign-up/email', { ...credentials, name: 'Ana', firstName: 'Ana' });
    assert.strictEqual(signup.status, 200);
    assert.strictEqual((await post('/sign-in/email', credentials)).status, 200);
    assert.strictEqual(db.session.length, 2);

    for (const status of ['SUSPENDED', 'DELETED']) {
      db.user[0].status = status;
      const response = await post('/sign-in/email', credentials);
      assert.strictEqual(response.status, 403);
      assert.strictEqual(((await response.json()) as Row).code, 'ACCOUNT_NOT_ACTIVE');
      assert.deepStrictEqual(response.headers.getSetCookie(), []);
      assert.strictEqual(db.session.length, 2);
    }
  });
});
