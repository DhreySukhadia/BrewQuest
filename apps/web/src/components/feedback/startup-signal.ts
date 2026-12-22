/**
 * Completion signal for the startup animation.
 *
 * `StartupAnimation` marks itself complete once its overlay has gone (or immediately when it is
 * skipped because it already played during this page load). Anything that must not start until
 * the page is actually visible — e.g. the landing intro — subscribes with `onStartupComplete`.
 *
 * Module scope matches the animation's own "once per full page load" rule: it survives client-side
 * navigation and resets on reload.
 */

let complete = false;
const listeners = new Set<() => void>();

export function markStartupComplete() {
  if (complete) return;
  complete = true;
  listeners.forEach((listener) => listener());
  listeners.clear();
}

/** Runs `listener` once the startup animation has finished. Returns an unsubscribe function. */
export function onStartupComplete(listener: () => void): () => void {
  if (complete) {
    listener();
    return () => {};
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
