import { after, before, describe, it, mock } from 'node:test';
import assert from 'node:assert';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../dist/app.module.js';
import { auth } from '../dist/lib/auth.js';
import { PrismaService } from '../dist/prisma/prisma.service.js';
import { userProfileSelect } from '../dist/modules/users/services/users.service.js';

const row = (id: string, role = 'USER') => ({
  id,
  name: `Name ${id}`,
  firstName: 'Name',
  lastName: id,
  username: id,
  email: `${id}@example.com`,
  emailVerified: true,
  image: null,
  profilePicture: null,
  role,
  status: 'ACTIVE',
  experienceTier: 'BEGINNER',
  lastLoginAt: new Date(),
  deletedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
});

/** Applies the `select` the service sends, so a missing projection leaks fields and fails. */
const findUnique = mock.fn(
  async ({ where, select }: { where: { id: string }; select?: Record<string, true> }) => {
    const user = [row('alice'), row('bob'), row('admin', 'ADMIN')].find((u) => u.id === where.id);
    if (!user || !select) return user ?? null;
    return Object.fromEntries(Object.entries(user).filter(([key]) => select[key]));
  },
);

describe('AppModule over HTTP', () => {
  let app: INestApplication;
  let baseUrl: string;

  before(async () => {
    // Session lookup is stubbed: the "cookie" names the signed-in user.
    mock.method(auth.api, 'getSession', (async ({ headers }: { headers: Headers }) => {
      const id = headers.get('cookie');
      return id
        ? { user: row(id, id === 'admin' ? 'ADMIN' : 'USER'), session: { userId: id, token: 't' } }
        : null;
    }) as never);
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ client: { user: { findUnique } } })
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    await app.listen(0, '127.0.0.1');
    baseUrl = await app.getUrl();
  });

  after(async () => {
    await app?.close();
    mock.restoreAll();
  });

  const request = (path: string, cookie?: string, method = 'GET') =>
    fetch(`${baseUrl}${path}`, { method, headers: cookie ? { cookie } : {} });

  describe('GET /users/:id', () => {
    it('blocks unauthenticated requests with 401 and never queries the user', async () => {
      const calls = findUnique.mock.callCount();
      assert.strictEqual((await request('/users/alice')).status, 401);
      assert.strictEqual(findUnique.mock.callCount(), calls);
    });

    it('returns 403 for another user, whether or not that ID exists', async () => {
      const calls = findUnique.mock.callCount();
      assert.strictEqual((await request('/users/bob', 'alice')).status, 403);
      assert.strictEqual((await request('/users/does-not-exist', 'alice')).status, 403);
      assert.strictEqual(findUnique.mock.callCount(), calls);
    });

    for (const viewer of ['alice', 'admin']) {
      it(`returns alice's safe profile projection to ${viewer}`, async () => {
        const response = await request('/users/alice', viewer);
        assert.strictEqual(response.status, 200);
        const body = (await response.json()) as Record<string, unknown>;
        assert.strictEqual(body.id, 'alice');
        assert.deepStrictEqual(Object.keys(body).sort(), Object.keys(userProfileSelect).sort());
        for (const field of ['deletedAt', 'lastLoginAt', 'accounts', 'sessions']) {
          assert.ok(!(field in body), `${field} must not be exposed`);
        }
      });
    }

    it('returns 404 when an admin requests a missing user', async () => {
      assert.strictEqual((await request('/users/does-not-exist', 'admin')).status, 404);
    });
  });

  describe('unmounted stub modules and removed stub routes', () => {
    for (const [method, path] of [
      ['POST', '/analytics/event'],
      ['POST', '/beanii/chat'],
      ['GET', '/brew-logs/user/alice'],
      ['GET', '/coffee-dna/coffee-1'],
      ['GET', '/recommendations'],
      // The search module is mounted with /search/coffees and /search/coffee-picker instead.
      ['GET', '/search'],
      ['GET', '/search?query=chocolate'],
    ]) {
      it(`${method} ${path} is not exposed`, async () => {
        assert.strictEqual((await request(path, 'admin', method)).status, 404);
      });
    }
  });

  describe('routes that require a session', () => {
    for (const [method, path] of [
      ['GET', '/search/coffee-picker'],
      ['GET', '/custom-coffees'],
      ['POST', '/custom-coffees'],
      ['GET', '/custom-coffees/c-1'],
      ['PATCH', '/custom-coffees/c-1'],
      ['DELETE', '/custom-coffees/c-1'],
    ]) {
      it(`${method} ${path} returns 401 without one`, async () => {
        assert.strictEqual((await request(path, undefined, method)).status, 401);
      });
    }
  });
});
