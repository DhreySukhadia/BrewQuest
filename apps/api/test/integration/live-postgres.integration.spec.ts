import '../../dist/config/load-env.js';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert';
import { randomUUID } from 'node:crypto';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { toNodeHandler } from 'better-auth/node';
import { CoffeeFormat, CoffeeReviewStatus, CoffeeSource, prisma, Role } from '@brewquest/db';
import { AppModule } from '../../dist/app.module.js';
import { auth } from '../../dist/lib/auth.js';
import { userProfileSelect } from '../../dist/modules/users/services/users.service.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL must be set to run live PostgreSQL integration tests.');
}
const dbHost = new URL(databaseUrl).hostname;
if (dbHost !== 'localhost' && dbHost !== '127.0.0.1') {
  throw new Error(
    `Refusing to run integration tests against non-local database host '${dbHost}'. Only localhost or 127.0.0.1 is allowed.`,
  );
}

function extractCookieHeader(setCookies: string[]): string {
  return setCookies
    .map((entry) => entry.split(';', 1)[0])
    .filter(Boolean)
    .join('; ');
}

describe('Live PostgreSQL integration suite', () => {
  let app: INestApplication;
  let baseUrl: string;

  const createdUserIds: string[] = [];
  const createdCoffeeIds: string[] = [];

  const runSuffix = randomUUID().slice(0, 8);
  const memberCredentials = {
    name: `Integration Member ${runSuffix}`,
    firstName: 'Member',
    lastName: runSuffix,
    email: `member-${runSuffix}@brewquest.test`,
    password: 'BrewQuestTestPassword123!',
  };
  const adminCredentials = {
    name: `Integration Admin ${runSuffix}`,
    firstName: 'Admin',
    lastName: runSuffix,
    email: `admin-${runSuffix}@brewquest.test`,
    password: 'BrewQuestAdminPassword123!',
  };

  let memberUserId = '';
  let adminUserId = '';
  let memberCookie = '';
  let adminCookie = '';
  let submittedCommunityCoffeeId = '';
  let userCustomCoffeeId = '';

  before(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication({ logger: false });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );

    const expressApp = app.getHttpAdapter().getInstance();
    expressApp.all('/api/auth/*', toNodeHandler(auth));

    await app.listen(0, '127.0.0.1');
    baseUrl = await app.getUrl();
  });

  after(async () => {
    try {
      if (createdCoffeeIds.length > 0) {
        await prisma.coffee.deleteMany({
          where: { id: { in: createdCoffeeIds } },
        });
      }
      if (createdUserIds.length > 0) {
        await prisma.user.deleteMany({
          where: { id: { in: createdUserIds } },
        });
      }
    } finally {
      await app?.close();
    }
  });

  it('1. serves seeded VERIFIED + OFFICIAL coffees and their attributes from PostgreSQL', async () => {
    const coffeesResponse = await fetch(`${baseUrl}/coffees`);
    assert.strictEqual(coffeesResponse.status, 200);

    const coffees = (await coffeesResponse.json()) as Array<{
      id: string;
      name: string;
      source: CoffeeSource;
      roaster: { id: string; name: string } | null;
    }>;

    assert.ok(coffees.length >= 12, `Expected at least 12 seeded coffees, got ${coffees.length}`);
    const seeded = coffees.find((c) => c.id === 'seed-coffee-blue-tokai-attikan');
    assert.ok(seeded, 'Expected seeded coffee seed-coffee-blue-tokai-attikan in GET /coffees');
    assert.strictEqual(seeded.source, CoffeeSource.OFFICIAL);
    assert.ok(!('reviewStatus' in seeded), 'Public response must not expose reviewStatus');

    const attrsResponse = await fetch(`${baseUrl}/coffees/${seeded.id}/attributes`);
    assert.strictEqual(attrsResponse.status, 200);
    const attrs = (await attrsResponse.json()) as Array<{
      coffeeId: string;
      attributeId: string;
      strength: number | null;
      attribute: { name: string; category: string };
    }>;
    assert.ok(attrs.length > 0, 'Expected seeded attributes on Attikan Estate');
    assert.strictEqual(attrs[0].coffeeId, seeded.id);
    assert.ok(typeof attrs[0].attribute.name === 'string');
  });

  it('2. persists Better Auth signup & login in PostgreSQL and enforces GET /users/:id ownership', async () => {
    // Sign up regular member
    const signupMemberRes = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost:3000',
      },
      body: JSON.stringify(memberCredentials),
    });
    assert.strictEqual(signupMemberRes.status, 200);
    const signupMemberBody = (await signupMemberRes.json()) as {
      user: { id: string; email: string; role: string };
    };
    memberUserId = signupMemberBody.user.id;
    createdUserIds.push(memberUserId);

    // Sign in regular member explicitly to verify login & session cookie issuance
    const loginMemberRes = await fetch(`${baseUrl}/api/auth/sign-in/email`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost:3000',
      },
      body: JSON.stringify({
        email: memberCredentials.email,
        password: memberCredentials.password,
      }),
    });
    assert.strictEqual(loginMemberRes.status, 200);
    memberCookie = extractCookieHeader(loginMemberRes.headers.getSetCookie());
    assert.ok(
      memberCookie.includes('better-auth.session_token='),
      'Expected Better Auth session_token cookie on sign-in',
    );

    // Sign up second user and promote to ADMIN in PostgreSQL
    const signupAdminRes = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost:3000',
      },
      body: JSON.stringify(adminCredentials),
    });
    assert.strictEqual(signupAdminRes.status, 200);
    const signupAdminBody = (await signupAdminRes.json()) as { user: { id: string } };
    adminUserId = signupAdminBody.user.id;
    createdUserIds.push(adminUserId);
    adminCookie = extractCookieHeader(signupAdminRes.headers.getSetCookie());
    assert.ok(adminCookie.includes('better-auth.session_token='));

    await prisma.user.update({
      where: { id: adminUserId },
      data: { role: Role.ADMIN },
    });

    // Self GET /users/:id -> 200 with exact 12 safe fields
    const selfRes = await fetch(`${baseUrl}/users/${memberUserId}`, {
      headers: { cookie: memberCookie },
    });
    assert.strictEqual(selfRes.status, 200);
    const selfBody = (await selfRes.json()) as Record<string, unknown>;
    assert.strictEqual(selfBody.id, memberUserId);
    assert.deepStrictEqual(Object.keys(selfBody).sort(), Object.keys(userProfileSelect).sort());

    // Other user GET /users/:id -> 403
    const otherRes = await fetch(`${baseUrl}/users/${adminUserId}`, {
      headers: { cookie: memberCookie },
    });
    assert.strictEqual(otherRes.status, 403);
  });

  it('3. keeps POST /coffees DRAFT submission hidden from public GET /coffees and GET /coffees/:id', async () => {
    const createRes = await fetch(`${baseUrl}/coffees`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: memberCookie,
      },
      body: JSON.stringify({
        name: `Integration Draft Coffee ${runSuffix}`,
        origin: 'Colombia',
        roast: 'Light',
      }),
    });
    assert.strictEqual(createRes.status, 201);

    const created = (await createRes.json()) as { id: string; source: CoffeeSource };
    submittedCommunityCoffeeId = created.id;
    createdCoffeeIds.push(submittedCommunityCoffeeId);
    assert.strictEqual(created.source, CoffeeSource.COMMUNITY);

    const dbRow = await prisma.coffee.findUnique({
      where: { id: submittedCommunityCoffeeId },
      select: { source: true, reviewStatus: true, submittedByUserId: true },
    });
    assert.strictEqual(dbRow?.source, CoffeeSource.COMMUNITY);
    assert.strictEqual(dbRow?.reviewStatus, CoffeeReviewStatus.DRAFT);
    assert.strictEqual(dbRow?.submittedByUserId, memberUserId);

    const listRes = await fetch(`${baseUrl}/coffees`);
    const list = (await listRes.json()) as Array<{ id: string }>;
    assert.ok(
      !list.some((c) => c.id === submittedCommunityCoffeeId),
      'DRAFT coffee must not appear in GET /coffees',
    );

    const detailRes = await fetch(`${baseUrl}/coffees/${submittedCommunityCoffeeId}`);
    assert.strictEqual(detailRes.status, 404);
  });

  it('4. hides USER_CUSTOM coffees from public endpoints and blocks ADMIN verification (400)', async () => {
    const customCoffee = await prisma.coffee.create({
      data: {
        name: `Private Custom Blend ${runSuffix}`,
        source: CoffeeSource.USER_CUSTOM,
        reviewStatus: CoffeeReviewStatus.DRAFT,
        submittedByUserId: memberUserId,
      },
      select: { id: true },
    });
    userCustomCoffeeId = customCoffee.id;
    createdCoffeeIds.push(userCustomCoffeeId);

    const listRes = await fetch(`${baseUrl}/coffees`);
    const list = (await listRes.json()) as Array<{ id: string }>;
    assert.ok(
      !list.some((c) => c.id === userCustomCoffeeId),
      'USER_CUSTOM coffee must never appear in GET /coffees',
    );

    const detailRes = await fetch(`${baseUrl}/coffees/${userCustomCoffeeId}`);
    assert.strictEqual(detailRes.status, 404);

    const reviewCustomRes = await fetch(`${baseUrl}/coffees/${userCustomCoffeeId}/review`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        cookie: adminCookie,
      },
      body: JSON.stringify({ reviewStatus: CoffeeReviewStatus.VERIFIED }),
    });
    assert.strictEqual(reviewCustomRes.status, 400);
  });

  it('5. enforces ADMIN role on PATCH /coffees/:id/review and exposes VERIFIED COMMUNITY coffee publicly', async () => {
    // Regular USER -> 403
    const userReviewRes = await fetch(`${baseUrl}/coffees/${submittedCommunityCoffeeId}/review`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        cookie: memberCookie,
      },
      body: JSON.stringify({ reviewStatus: CoffeeReviewStatus.VERIFIED }),
    });
    assert.strictEqual(userReviewRes.status, 403);

    // ADMIN without a format -> 400, and the coffee stays a DRAFT
    const missingFormatRes = await fetch(
      `${baseUrl}/coffees/${submittedCommunityCoffeeId}/review`,
      {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          cookie: adminCookie,
        },
        body: JSON.stringify({ reviewStatus: CoffeeReviewStatus.VERIFIED }),
      },
    );
    assert.strictEqual(missingFormatRes.status, 400);

    // ADMIN -> 200
    const adminReviewRes = await fetch(`${baseUrl}/coffees/${submittedCommunityCoffeeId}/review`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        cookie: adminCookie,
      },
      body: JSON.stringify({
        reviewStatus: CoffeeReviewStatus.VERIFIED,
        format: CoffeeFormat.WHOLE_BEAN,
        reviewNotes: 'Approved in live integration test',
      }),
    });
    assert.strictEqual(adminReviewRes.status, 200);

    const verifiedRow = await prisma.coffee.findUnique({
      where: { id: submittedCommunityCoffeeId },
      select: { reviewStatus: true, reviewedByAdminId: true, reviewedAt: true },
    });
    assert.strictEqual(verifiedRow?.reviewStatus, CoffeeReviewStatus.VERIFIED);
    assert.strictEqual(verifiedRow?.reviewedByAdminId, adminUserId);
    assert.ok(verifiedRow?.reviewedAt instanceof Date);

    // Newly verified COMMUNITY coffee is now publicly visible
    const listRes = await fetch(`${baseUrl}/coffees`);
    assert.strictEqual(listRes.status, 200);
    const list = (await listRes.json()) as Array<{ id: string }>;
    assert.ok(
      list.some((c) => c.id === submittedCommunityCoffeeId),
      'Verified COMMUNITY coffee should appear in GET /coffees',
    );

    const detailRes = await fetch(`${baseUrl}/coffees/${submittedCommunityCoffeeId}`);
    assert.strictEqual(detailRes.status, 200);
  });
});
