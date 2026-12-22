/** The error shape Better Auth's client returns (`{ data, error }`). */
export interface AuthClientError {
  code?: string;
  message?: string;
  status?: number;
  statusText?: string;
}

/** Copy for the Better Auth (and BrewQuest server) error codes these forms can meet. */
const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password don't match. Check them and try again.",
  INVALID_EMAIL: 'Enter a valid email address.',
  INVALID_PASSWORD: "That password isn't right.",
  USER_ALREADY_EXISTS: 'An account with this email already exists. Try logging in instead.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    'An account with this email already exists. Log in, or use another email.',
  PASSWORD_TOO_SHORT: 'That password is too short.',
  PASSWORD_TOO_LONG: 'That password is too long.',
  EMAIL_NOT_VERIFIED: 'Verify your email address before logging in.',
  INVALID_TOKEN: 'This link has expired or has already been used.',
  TOKEN_EXPIRED: 'This link has expired.',
  RESET_PASSWORD_DISABLED:
    "Password reset by email isn't switched on for BrewQuest yet, so no link was sent.",
  VERIFICATION_EMAIL_NOT_ENABLED:
    "Email verification isn't switched on for BrewQuest yet, so no email was sent.",
  EMAIL_ALREADY_VERIFIED: 'This email address is already verified.',
  PROVIDER_NOT_FOUND: "That sign-in option isn't available right now.",
};

/** Codes meaning the server deliberately has this feature switched off. */
export const FEATURE_DISABLED_CODES = new Set([
  'RESET_PASSWORD_DISABLED',
  'VERIFICATION_EMAIL_NOT_ENABLED',
]);

/** A sentence a person can act on, for any error the auth client returns. */
export function authErrorMessage(error: AuthClientError | null | undefined): string {
  if (!error) return 'Something went wrong. Please try again.';
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
  if (error.status === 429) return 'Too many attempts. Wait a minute, then try again.';
  if (!error.status || error.status >= 500) {
    return "We couldn't reach BrewQuest just now. Check your connection and try again.";
  }
  // Server-side validation (e.g. MISSING_FIELD / INVALID_FIELD from auth-user.ts) carries a
  // readable message of its own.
  return error.message || 'Something went wrong. Please try again.';
}

/**
 * Better Auth's client resolves `{ data, error }` for server responses but throws when the
 * request never completes (offline, server unreachable). This turns that throw into an ordinary
 * error result, so forms always leave their busy state and can say what happened.
 */
export async function guardAuthCall<R extends { error: unknown }>(
  call: () => Promise<R>,
): Promise<R | { data: null; error: AuthClientError }> {
  try {
    return await call();
  } catch {
    return { data: null, error: { status: 0, message: 'Network request failed' } };
  }
}
