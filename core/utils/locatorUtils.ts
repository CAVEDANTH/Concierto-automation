/**
 * ============================================================================
 * LOCATOR UTILS – PRIMARY-FIRST, FALLBACKS ONLY WHEN NEEDED
 * ============================================================================
 *
 * Use these helpers instead of chaining .or() locators. Playwright's .or() can
 * evaluate all alternatives and increase wait time. Primary-first tries the
 * best locator (e.g. getByRole) with a short timeout, then fallbacks in order.
 * This reduces suite time (e.g. from ~17 min to ~5–6 min for discovery flows).
 *
 * Best practice: primary = most stable (role/aria/text); fallbacks = structural
 * or class-based only when UI changes.
 *
 * @module core/utils/locatorUtils
 */

/** Recommended timeout for primary locator so fallbacks are tried sooner (e.g. 5s). */
export const PRIMARY_TIMEOUT_MS = 5000;

/**
 * Try primary action first; if it fails, try each fallback in order.
 * Use instead of locator1.or(locator2).or(locator3) to avoid evaluating
 * all locators and to prefer the best (primary) locator. Reduces suite time.
 *
 * In primary/fallbacks use short timeout for primary (e.g. loc.click({ timeout: 5000 }))
 * so fallbacks are tried sooner; use default timeout in fallbacks.
 *
 * @param primary - Async action using the best locator (e.g. getByRole).
 * @param fallbacks - Fallback actions to try if primary fails.
 * @returns Result of primary or first successful fallback.
 * @throws Last error if all attempts fail.
 */
export async function tryPrimaryThenFallbacks<T>(
  primary: () => Promise<T>,
  fallbacks: Array<() => Promise<T>>
): Promise<T> {
  let lastError: unknown;
  try {
    return await primary();
  } catch (e) {
    lastError = e;
  }

  for (const fb of fallbacks) {
    try {
      return await fb();
    } catch (e) {
      lastError = e;
    }
  }

  throw lastError;
}

/**
 * Same as tryPrimaryThenFallbacks but for void actions (click, waitFor, etc.).
 */
export async function tryPrimaryThenFallbacksVoid(
  primary: () => Promise<void>,
  fallbacks: Array<() => Promise<void>>
): Promise<void> {
  await tryPrimaryThenFallbacks(primary, fallbacks);
}
