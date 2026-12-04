/**
 * Errors from user callbacks that Codeshine does not wait for.
 */

/**
 * Whether a callback returned a promise (an `async` function passes a `=> void` type).
 */
export function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return (
    (typeof value === 'object' || typeof value === 'function') &&
    value !== null &&
    typeof (value as { then?: unknown }).then === 'function'
  );
}

/**
 * Give a promise returned by a callback nobody waits for a rejection handler, so its error is
 * logged with `console.error` instead of becoming an unhandled rejection.
 */
export function reportRejection(result: unknown, callback: string): void {
  if (isPromiseLike(result)) {
    result.then(undefined, (error: unknown) => {
      console.error(`[codeshine] ${callback} rejected:`, error);
    });
  }
}
