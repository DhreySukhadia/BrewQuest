import { SetMetadata } from '@nestjs/common';
import type { Role } from '@brewquest/db';

export const ROLES_KEY = 'roles';

/**
 * Restricts a route or controller to the given roles. Enforced by RolesGuard, which must run
 * after AuthGuard: `@UseGuards(AuthGuard, RolesGuard) @Roles(Role.ADMIN)`.
 */
export const Roles = (...roles: [Role, ...Role[]]) => SetMetadata(ROLES_KEY, roles);
