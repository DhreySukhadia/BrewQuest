import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { isAPIError } from 'better-auth/api';
import { fromNodeHeaders } from 'better-auth/node';
import { auth, type AuthSession, type AuthUser } from '../../lib/auth';

export type AuthenticatedRequest = Request & {
  user: AuthUser;
  session: Omit<AuthSession['session'], 'token'>;
};

/**
 * Server-side authorization boundary for protected routes.
 *
 * Resolves the Better Auth session from the request cookie (Better Auth verifies
 * the signature, looks up the session and its user, and rejects expired sessions),
 * then requires the user's account status to be ACTIVE.
 *
 * 401: no valid session. 403: account not ACTIVE. 503: the session could not be checked
 * (e.g. database unavailable), which must not look like a signed-out user.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const result = await this.resolveSession(request);

    if (!result) {
      throw new UnauthorizedException();
    }

    if (result.user.status !== 'ACTIVE') {
      throw new ForbiddenException('Account is not active');
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { token, ...session } = result.session;
    request.user = result.user;
    request.session = session;
    return true;
  }

  private async resolveSession(request: Request): Promise<AuthSession | null> {
    try {
      return await auth.api.getSession({
        headers: fromNodeHeaders(request.headers),
        // Always read the current session/user from the database, and leave session
        // refresh to the client's get-session call (the guard cannot re-issue the cookie).
        query: { disableCookieCache: true, disableRefresh: true },
      });
    } catch (error) {
      if (isAPIError(error) && error.statusCode === 401) {
        return null;
      }

      this.logger.error(
        'Failed to resolve session',
        error instanceof Error ? error.stack : String(error),
      );
      throw new ServiceUnavailableException('Unable to verify session');
    }
  }
}
