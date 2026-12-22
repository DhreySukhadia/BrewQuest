import { describe, it } from 'node:test';
import assert from 'node:assert';
import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@brewquest/db';
import { Roles } from '../dist/common/decorators/roles.decorator.js';
import { RolesGuard } from '../dist/common/guards/roles.guard.js';

const guard = new RolesGuard(new Reflector());

function contextFor(user: { role?: string } | undefined, handlerRoles?: Role, classRoles?: Role) {
  const handler = () => undefined;
  class TestController {}
  if (handlerRoles) Roles(handlerRoles)(handler);
  if (classRoles) Roles(classRoles)(TestController);
  return {
    getHandler: () => handler,
    getClass: () => TestController,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('returns true when the user has the required role', () => {
    assert.strictEqual(guard.canActivate(contextFor({ role: 'ADMIN' }, Role.ADMIN)), true);
  });

  it('throws 403 for a wrong role', () => {
    assert.throws(
      () => guard.canActivate(contextFor({ role: 'USER' }, Role.ADMIN)),
      ForbiddenException,
    );
  });

  it('throws 403 when the user or their role is missing', () => {
    for (const user of [undefined, {}]) {
      assert.throws(() => guard.canActivate(contextFor(user, Role.ADMIN)), ForbiddenException);
    }
  });

  it('enforces controller-level roles', () => {
    const context = contextFor({ role: 'USER' }, undefined, Role.ADMIN);
    assert.throws(() => guard.canActivate(context), ForbiddenException);
  });

  it('lets handler-level roles override controller-level roles', () => {
    const context = contextFor({ role: 'USER' }, Role.USER, Role.ADMIN);
    assert.strictEqual(guard.canActivate(context), true);
  });

  it('does not restrict routes without @Roles', () => {
    assert.strictEqual(guard.canActivate(contextFor({ role: 'USER' })), true);
  });
});
