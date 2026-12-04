/**
 * Deep merge utilities
 */

type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

/**
 * Keys that are never merged: they address the prototype chain, not data.
 */
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Check if a value is a plain object
 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.prototype.toString.call(value) === '[object Object]'
  );
}

/**
 * Deep merge two objects
 */
export function deepMerge<T extends Record<string, unknown>>(target: T, source: DeepPartial<T>): T {
  const result = { ...target };

  for (const key in source) {
    // `__proto__` (an own key in parsed JSON) would replace the result's
    // prototype, and `constructor`/`prototype` are never theme data.
    if (UNSAFE_KEYS.has(key)) continue;
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      const sourceValue = source[key];
      const targetValue = result[key];

      if (isPlainObject(sourceValue) && isPlainObject(targetValue)) {
        (result as Record<string, unknown>)[key] = deepMerge(
          targetValue as Record<string, unknown>,
          sourceValue as DeepPartial<Record<string, unknown>>
        );
      } else if (sourceValue !== undefined) {
        (result as Record<string, unknown>)[key] = sourceValue;
      }
    }
  }

  return result;
}

/**
 * Shallow merge with defaults. An override that is `undefined` keeps the
 * default (like `deepMerge`), so options forwarded unset do not erase it.
 */
export function mergeWithDefaults<T extends Record<string, unknown>>(
  defaults: T,
  overrides?: Partial<T>
): T {
  if (!overrides) {
    return { ...defaults };
  }
  // Object.fromEntries defines own data properties: a `__proto__` key stays data
  const defined = Object.fromEntries(
    Object.entries(overrides).filter(([, value]) => value !== undefined)
  ) as Partial<T>;
  return { ...defaults, ...defined };
}
