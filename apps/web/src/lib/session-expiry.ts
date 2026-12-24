let ending: Promise<boolean> | null = null;

/**
 * Ends a session the API no longer accepts (401) and sends the browser to the login page.
 *
 * The cookie is cleared first: middleware.ts only checks that a session cookie exists, so with
 * a dead cookie still in place `/login` would bounce back to `/dashboard`, get another 401, and
 * loop. Simultaneous 401s share one sign-out. Never rejects, and does nothing on the server.
 *
 * Resolves to true when the browser is on its way to `/login`, false when the page stays.
 */
export function endExpiredSession(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  ending ??= signOutAndRedirect();
  return ending;
}

async function signOutAndRedirect(): Promise<boolean> {
  try {
    // Imported on use, so api-client.ts stays importable from server components.
    const { authClient } = await import('./auth-client');
    const { error } = await authClient.signOut();
    if (error) throw error;
  } catch {
    // The cookie may still be there, so redirecting could loop. Stay on the page, where the
    // caller shows its error, and let the next 401 try again.
    ending = null;
    return false;
  }

  const { pathname, search } = window.location;
  // A full page load drops everything held in memory for the old session. `replace` keeps the
  // dead page out of the history, so Back can't return to it.
  window.location.replace(`/login?callbackUrl=${encodeURIComponent(pathname + search)}`);
  return true;
}
