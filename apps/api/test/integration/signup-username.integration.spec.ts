import { assertLocalDatabase, startApp } from './support.ts';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert';
import { randomUUID } from 'node:crypto';
import { prisma } from '@brewquest/db';
import { auth } from '../../dist/lib/auth.js';

assertLocalDatabase();

const PARALLEL = 8;

describe('Simultaneous signups with the same first name (live PostgreSQL)', () => {
  const suffix = randomUUID().slice(0, 8);
  const emailDomain = `@${suffix}.brewquest.test`;
  let api: Awaited<ReturnType<typeof startApp>>;

  const inParallel = <T>(run: (index: number) => Promise<T>) =>
    Promise.all(Array.from({ length: PARALLEL }, (_, index) => run(index)));
  const signUp = async (name: string, index: number, extra: Record<string, unknown> = {}) => {
    const response = await api.postSignUp({
      name,
      firstName: name,
      email: `${name}-${index}${emailDomain}`,
      password: `Test-${suffix}-password`,
      ...extra,
    });
    const body = (await response.json()) as { code?: string };
    return { status: response.status, code: body.code };
  };
  const usernamesLike = async (name: string) =>
    (
      await prisma.user.findMany({
        where: { firstName: name },
        select: { username: true },
      })
    ).map(({ username }) => username);

  before(async () => {
    api = await startApp();
  });

  after(async () => {
    try {
      await prisma.user.deleteMany({ where: { email: { endsWith: emailDomain } } });
    } finally {
      await api?.app.close();
    }
  });

  it('gives every email signup its own generated username', async () => {
    const name = `mail${suffix}`;
    const results = await inParallel((index) => signUp(name, index));
    assert.deepStrictEqual(
      results.map(({ status }) => status),
      Array(PARALLEL).fill(200),
    );
    const usernames = await usernamesLike(name);
    assert.strictEqual(new Set(usernames).size, PARALLEL);
    assert.ok(usernames.includes(name), 'one person still gets the plain name');
    assert.ok(
      usernames.every((username) => new RegExp(`^${name}(\\d{4}|\\d{6})?$`).test(username)),
    );
  });

  it('gives every Google signup its own generated username', async () => {
    const name = `goog${suffix}`;
    // The call Better Auth's OAuth callback makes for a new user, with the real hooks.
    const { internalAdapter } = await auth.$context;
    await inParallel((index) =>
      internalAdapter.createOAuthUser(
        { name, firstName: name, email: `${name}-${index}${emailDomain}`, emailVerified: true },
        { providerId: 'google', accountId: `${name}-${index}` },
      ),
    );
    const usernames = await usernamesLike(name);
    assert.strictEqual(new Set(usernames).size, PARALLEL);
    assert.strictEqual(
      await prisma.account.count({ where: { accountId: { startsWith: name } } }),
      PARALLEL,
    );
  });

  it('gives a requested username to one person and tells the others it is taken', async () => {
    const name = `want${suffix}`;
    const results = await inParallel((index) => signUp(name, index, { username: `${name}_x` }));
    assert.strictEqual(results.filter(({ status }) => status === 200).length, 1);
    for (const result of results.filter(({ status }) => status !== 200)) {
      assert.deepStrictEqual(result, { status: 422, code: 'USERNAME_IS_ALREADY_TAKEN' });
    }
    assert.deepStrictEqual(await usernamesLike(name), [`${name}_x`]);
  });

  it('still creates only one account when the same email signs up twice at once', async () => {
    const name = `dupe${suffix}`;
    const email = `${name}${emailDomain}`;
    const results = await inParallel((index) => signUp(name, index, { email }));
    assert.strictEqual(results.filter(({ status }) => status === 200).length, 1);
    assert.ok(results.every(({ status }) => status === 200 || status === 422));
    assert.strictEqual(await prisma.user.count({ where: { email } }), 1);
  });
});
