export const AUTH_SECRET_MIN_LENGTH = 32;

/**
 * Returns BETTER_AUTH_SECRET, or throws when it is missing or too short. There is deliberately
 * no fallback: this key signs session cookies and encrypts stored OAuth tokens.
 */
export function getAuthSecret(env: NodeJS.ProcessEnv = process.env): string {
  const secret = env.BETTER_AUTH_SECRET?.trim();

  if (!secret) {
    throw new Error(
      'BETTER_AUTH_SECRET is required. Set it in the environment or apps/api/.env (generate one with `openssl rand -base64 32`).',
    );
  }

  if (secret.length < AUTH_SECRET_MIN_LENGTH) {
    throw new Error(
      `BETTER_AUTH_SECRET must be at least ${AUTH_SECRET_MIN_LENGTH} characters long (received ${secret.length}).`,
    );
  }

  return secret;
}
