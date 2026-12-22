export const AUTH_SECRET_MIN_LENGTH = 32;

const PLACEHOLDER_SECRET_PATTERN =
  /^brewquest_super_secret_key_change_me_in_production$|replace-with-|change[-_]me|example/i;

/**
 * Returns BETTER_AUTH_SECRET, or throws when it is missing, too short, or a placeholder value.
 * There is deliberately no fallback: this key signs session cookies and encrypts stored OAuth tokens.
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

  if (PLACEHOLDER_SECRET_PATTERN.test(secret)) {
    throw new Error(
      'BETTER_AUTH_SECRET must not be a placeholder value. Generate a unique secret with `openssl rand -base64 32`.',
    );
  }

  return secret;
}
