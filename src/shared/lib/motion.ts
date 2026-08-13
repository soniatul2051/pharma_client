/**
 * Shared timing for overlay enter/exit animations (Drawer, GlobalSearch).
 *
 * The duration lives here rather than in each component because it has to stay
 * in step with the Tailwind `duration-*` class the markup uses — a JS timeout
 * that outlives the CSS transition leaves a frozen panel on screen, and one
 * that fires early cuts the animation off. One constant, one place to change.
 */

/** Matches the `duration-200` utility used by the overlay components. */
export const OVERLAY_TRANSITION_MS = 200;

/**
 * Read at close time rather than cached, so a user toggling the OS setting
 * mid-session is respected without a reload.
 *
 * Callers should skip the *delay* as well as the movement: keeping a 200ms wait
 * with no animation to fill it just feels like lag.
 */
export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/** Delay to wait before unmounting, honouring the reduced-motion preference. */
export const exitDelay = (): number => (prefersReducedMotion() ? 0 : OVERLAY_TRANSITION_MS);
