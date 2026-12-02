/**
 * Custom-language rules declared with `/g` or `/y` (1.1.1).
 *
 * Up to 1.1.0 a `/g` rule never matched, so `defineLang` with
 * `/\b(if|else)\b/g` tokenized every word as a variable.
 */

import { describe, it, expect } from 'vitest';
import { defineLang } from '../../src/languages/define-lang.js';
import { tokenize } from '../../src/core/tokenizer.js';
import { highlight } from '../../src/core/highlighter.js';
import { registerLanguage } from '../../src/languages/registry.js';
import { allLanguages } from '../../src/languages/index.js';
import { isLegacyInertPattern } from '../../src/languages/builtin.js';

const significant = (code: string, flags: string) => {
  const lang = defineLang({
    name: `flags-${flags || 'none'}`,
    patterns: [
      { pattern: new RegExp('\\b(if|else)\\b', flags), type: 'keyword' },
      { pattern: new RegExp('"[^"]*"', flags), type: 'string' },
      { pattern: new RegExp('\\b\\d+\\b', flags), type: 'number' },
    ],
  });
  return tokenize(code, lang)
    .filter((t) => t.type !== 'plain')
    .map((t) => `${t.type}:${t.value}`);
};

describe('custom language patterns with /g or /y', () => {
  const expected = ['keyword:if', 'string:"a"', 'keyword:else', 'number:42'];

  for (const flags of ['', 'g', 'y', 'gy', 'gi']) {
    it(`matches rules declared with flags '${flags}' like rules without them`, () => {
      expect(significant('if "a" else 42', flags)).toEqual(expected);
    });
  }

  it('matches a /g rule repeatedly (no lastIndex carried between positions)', () => {
    expect(significant('if 1 else 22 if 3', 'g')).toEqual([
      'keyword:if',
      'number:1',
      'keyword:else',
      'number:22',
      'keyword:if',
      'number:3',
    ]);
  });

  it('highlights a registered custom /g language through highlight()', () => {
    registerLanguage(
      defineLang({
        name: 'flag-dsl',
        aliases: ['fdsl'],
        patterns: [{ pattern: /\bwhen\b/g, type: 'keyword' }],
      })
    );
    expect(highlight('when x', { language: 'fdsl' })).toMatch(/cs-keyword[^>]*>when</);
  });

  it('closes a custom embedded region whose end delimiter has /g', () => {
    const inner = defineLang({
      name: 'flag-inner',
      patterns: [{ pattern: /\bin\b/g, type: 'keyword' }],
    });
    registerLanguage(inner);
    const outer = defineLang({
      name: 'flag-outer',
      patterns: [{ pattern: /\bout\b/g, type: 'keyword' }],
      embeddedLanguages: [{ language: 'flag-inner', start: /<</g, end: />>/g }],
    });
    const types = tokenize('<< in >> out', outer)
      .filter((t) => t.type === 'keyword')
      .map((t) => t.value);
    expect(types).toEqual(['in', 'out']);
  });

  it('leaves the bundled definitions untouched (their /g rules stay inert as in 1.1.0)', () => {
    // Bundled `/g` rules never matched in 1.1.0; enabling them would change
    // the output of ~100 bundled languages in a patch release.
    const bundledGlobal = allLanguages
      .flatMap((l) => l.patterns.map((p) => p.pattern))
      .filter((re) => re.global);
    expect(bundledGlobal.length).toBeGreaterThan(0);
    expect(bundledGlobal.every((re) => isLegacyInertPattern(re))).toBe(true);
    expect(isLegacyInertPattern(/\bif\b/g)).toBe(false);
  });
});
