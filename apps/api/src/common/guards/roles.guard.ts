import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@brewquest/db';
import { ROLES_KEY } from '../decorators/roles.decorator';
import type { AuthenticatedRequest } from './auth.guard';

/**
 * Enforces `@Roles(...)` against the user AuthGuard attached to the request. Handler-level roles
 * override controller-level ones; routes without `@Roles` are not restricted by this guard.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest<Partial<AuthenticatedRequest>>();

    if (!user || !requiredRoles.some((role) => role === user.role)) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}
