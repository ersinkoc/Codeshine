/**
 * Internal helper for the bundled language definitions.
 *
 * Many bundled definitions declare their rules with the `/g` flag. Up to 1.1.0
 * the tokenizer never matched a `/g` rule, so those rules have always been
 * inert and the bundled output was produced without them. Custom languages now
 * get their `/g` and `/y` rules honoured (the flags are dropped when the rule is
 * matched); the bundled rules are recorded here so that their output stays
 * exactly what it was.
 *
 * Not part of the public API.
 */

import type { LanguageDefinition } from './types.js';
import { defineLang } from './define-lang.js';

const legacyInertPatterns = new WeakSet<RegExp>();

function collectGlobalPatterns(value: unknown, seen: Set<unknown>): void {
  if (value === null || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);
  if (value instanceof RegExp) {
    if (value.global) legacyInertPatterns.add(value);
    return;
  }
  for (const child of Object.values(value)) {
    collectGlobalPatterns(child, seen);
  }
}

/**
 * Whether every top-level alternative of `pattern` starts with `^`.
 */
function isLineAnchored(pattern: RegExp): boolean {
  const source = pattern.source;
  if (!source.startsWith('^')) return false;
  let depth = 0;
  let inClass = false;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char === '\\') {
      i++;
    } else if (inClass) {
      if (char === ']') inClass = false;
    } else if (char === '[') {
      inClass = true;
    } else if (char === '(') {
      depth++;
    } else if (char === ')') {
      depth--;
    } else if (char === '|' && depth === 0 && source[i + 1] !== '^') {
      return false;
    }
  }
  return true;
}

/**
 * `defineLang` for the definitions that ship with Codeshine: keeps their `/g`
 * rules inert, as they have always been, and applies their `^` rules (written
 * for the start of a line) only at the start of a line.
 */
export function defineBuiltinLang(definition: LanguageDefinition): LanguageDefinition {
  collectGlobalPatterns(definition, new Set());
  for (const rule of definition.patterns ?? []) {
    if (rule.lineStart === undefined && isLineAnchored(rule.pattern)) rule.lineStart = true;
  }
  return defineLang(definition);
}

/**
 * Whether `pattern` is a bundled `/g` rule that the tokenizer keeps inert.
 */
export function isLegacyInertPattern(pattern: RegExp): boolean {
  return legacyInertPatterns.has(pattern);
}
