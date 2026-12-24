/** Where people land after signing in when no other destination was requested. */
export const DEFAULT_SIGNED_IN_PATH = '/dashboard';

/** Where brand-new accounts go first. Onboarding has its own "Skip for now" to the dashboard. */
export const NEW_ACCOUNT_PATH = '/onboarding';

/**
 * The middleware sends signed-out visitors to `/login?callbackUrl=/the/page`. Only same-site
 * paths are honoured, so a crafted link can't bounce someone to another site after login.
 */
export function safeCallbackPath(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return DEFAULT_SIGNED_IN_PATH;
  }
  return value;
}
