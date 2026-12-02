/**
 * The bundled languages beyond Tier 1 on 100 KB single lines.
 *
 * Shapes that made a rule rescan to the end of the line at every occurrence (an opener whose closer never comes,
 * a tag name that never ends): before the tokenizer bounded how far a rule looks ahead, `regex` took 24 s on
 * `[^…`, `xml` 6.6 s on a long tag name, and `toml` / `sql` about 3.8 s. Same budget as adversarial.test.ts.
 */

import { describe, it, expect } from 'vitest';
import { tokenize } from '../../src/core/tokenizer.js';
import { allLanguages, tier1Languages } from '../../src/languages/index.js';

const SIZE = 100_000;
const BUDGET_MS = 3000;

const shapes: Record<string, string> = {
  caretBrackets: '[^'.repeat(SIZE / 2),
  regexClassOpeners: '(/['.repeat(SIZE / 3),
  cdataOpeners: '<![CDATA['.repeat(SIZE / 9),
  longTagName: '<' + 'a'.repeat(SIZE),
  longComponentName: '<A' + 'a'.repeat(SIZE),
};

const tier1 = new Set(tier1Languages.map((language) => language.name));
const languages = allLanguages.filter((language) => !tier1.has(language.name));

describe('tiers 2-7 on 100 KB adversarial lines', () => {
  for (const [name, input] of Object.entries(shapes)) {
    it(`tokenizes a 100 KB "${name}" line in every language within the budget`, () => {
      const slow: string[] = [];
      for (const language of languages) {
        const start = globalThis.performance.now();
        tokenize(input, language);
        const ms = globalThis.performance.now() - start;
        if (ms >= BUDGET_MS) slow.push(`${language.name}: ${Math.round(ms)}ms`);
      }
      expect(slow).toEqual([]);
    }, 300_000);
  }
});
