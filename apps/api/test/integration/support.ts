import '../../dist/config/load-env.js';
import assert from 'node:assert';
import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { toNodeHandler } from 'better-auth/node';
import { AppModule } from '../../dist/app.module.js';
import { auth } from '../../dist/lib/auth.js';

/** Integration tests write to the database, so they only ever run against a local one. */
export function assertLocalDatabase(): void {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL must be set to run live PostgreSQL integration tests.');
  }
  const { hostname } = new URL(databaseUrl);
  if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
    throw new Error(`Refusing to run integration tests against non-local host '${hostname}'.`);
  }
}

export interface TestResponse<T> {
  status: number;
  body: T;
}

/** Starts the real application (same pipes and auth mount as main.ts) on a random local port. */
export async function startApp() {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app: INestApplication = moduleRef.createNestApplication({ logger: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.getHttpAdapter().getInstance().all('/api/auth/*', toNodeHandler(auth));
  await app.listen(0, '127.0.0.1');
  const baseUrl = await app.getUrl();

  const request = async <T = Record<string, unknown>>(
    method: string,
    path: string,
    { cookie, body }: { cookie?: string; body?: unknown } = {},
  ): Promise<TestResponse<T>> => {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(cookie ? { cookie } : {}),
        ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await response.text();
    return { status: response.status, body: (text ? JSON.parse(text) : undefined) as T };
  };

  const postSignUp = (body: Record<string, unknown>) =>
    fetch(`${baseUrl}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
      body: JSON.stringify(body),
    });

  const signUp = async (role: string, suffix: string) => {
    const firstName = `${role}${suffix}`;
    const response = await postSignUp({
      name: firstName,
      firstName,
      email: `${firstName.toLowerCase()}@brewquest.test`,
      password: `Test-${suffix}-password`,
    });
    assert.strictEqual(response.status, 200);
    const { user } = (await response.json()) as { user: { id: string } };
    const cookie = response.headers
      .getSetCookie()
      .map((entry) => entry.split(';', 1)[0])
      .join('; ');
    return { id: user.id, cookie };
  };

  return { app, request, postSignUp, signUp };
}
