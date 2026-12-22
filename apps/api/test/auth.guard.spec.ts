import { afterEach, describe, it, mock } from 'node:test';
import assert from 'node:assert';
import {
  ForbiddenException,
  HttpException,
  Logger,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { APIError } from 'better-auth/api';
import { AuthGuard } from '../dist/common/guards/auth.guard.js';
import { auth } from '../dist/lib/auth.js';

function createContext() {
  const request: Record<string, unknown> = { headers: { cookie: 'better-auth.session_token=x' } };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { request, context };
}

const mockSession = (implementation: () => Promise<unknown>) =>
  mock.method(auth.api, 'getSession', implementation as never);

const sessionFor = (status: string) => ({
  user: { id: 'user-1', role: 'USER', status },
  session: { id: 'session-1', userId: 'user-1', token: 'secret-token' },
});

describe('AuthGuard', () => {
  afterEach(() => mock.restoreAll());

  it('throws 401 when there is no valid session', async () => {
    mockSession(async () => null);
    await assert.rejects(
      new AuthGuard().canActivate(createContext().context),
      UnauthorizedException,
    );
  });

  it('throws 401 when Better Auth itself reports UNAUTHORIZED', async () => {
    mockSession(async () => {
      throw new APIError('UNAUTHORIZED');
    });
    await assert.rejects(
      new AuthGuard().canActivate(createContext().context),
      UnauthorizedException,
    );
  });

  for (const status of ['SUSPENDED', 'DELETED']) {
    it(`throws 403 when the user is ${status}`, async () => {
      mockSession(async () => sessionFor(status));
      const { context, request } = createContext();
      await assert.rejects(new AuthGuard().canActivate(context), ForbiddenException);
      assert.strictEqual(request.user, undefined);
    });
  }

  it('attaches the user and a token-free session for ACTIVE users', async () => {
    mockSession(async () => sessionFor('ACTIVE'));
    const { context, request } = createContext();
    assert.strictEqual(await new AuthGuard().canActivate(context), true);
    assert.strictEqual((request.user as { id: string }).id, 'user-1');
    assert.deepStrictEqual(request.session, { id: 'session-1', userId: 'user-1' });
  });

  for (const [name, error] of [
    ['a raw database error', new Error('connect ECONNREFUSED 10.0.0.5:5432')],
    ['a wrapped Better Auth 500', new APIError('INTERNAL_SERVER_ERROR')],
  ] as const) {
    it(`logs ${name} and returns 503 instead of 401`, async () => {
      const logged = mock.method(Logger.prototype, 'error', () => undefined);
      mockSession(async () => {
        throw error;
      });
      await assert.rejects(new AuthGuard().canActivate(createContext().context), (err: unknown) => {
        assert.ok(err instanceof HttpException);
        assert.ok(!(err instanceof UnauthorizedException));
        assert.strictEqual(err.getStatus(), 503);
        assert.ok(!JSON.stringify(err.getResponse()).includes('ECONNREFUSED'));
        return true;
      });
      assert.strictEqual(logged.mock.callCount(), 1);
    });
  }
});
