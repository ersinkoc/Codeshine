/**
 * Adversarial inputs must finish quickly.
 *
 * Budgets are deliberately generous (a slow CI runner is several times slower
 * than a laptop) but far below what the quadratic/cubic versions needed: a
 * 100 KB single line took minutes in the tokenizer and the detector before the
 * fixes, so a regression still fails clearly.
 */

import { describe, it, expect } from 'vitest';
import { highlight } from '../../src/core/highlighter.js';
import { tokenize } from '../../src/core/tokenizer.js';
import { detectLanguage } from '../../src/core/detector.js';
import { allLanguages, tier1Languages } from '../../src/languages/index.js';

const SIZE = 100_000;

function timed(fn: () => void): number {
  const start = globalThis.performance.now();
  fn();
  return globalThis.performance.now() - start;
}

const adversarialLines: Record<string, string> = {
  backslashes: '\\'.repeat(SIZE),
  dots: 'a.'.repeat(SIZE / 2),
  parens: '('.repeat(SIZE),
  numbers: '1 '.repeat(SIZE / 2),
  minified: 'var a=1;function b(c){return c/2+/x/.test(c)}'.repeat(SIZE / 45),
  unterminatedString: '"' + 'a\\"'.repeat(SIZE / 3),
  templateOpeners: '`' + '${'.repeat(SIZE / 2),
  lessThan: '<'.repeat(SIZE),
  scriptOpeners: '<script'.repeat(SIZE / 7),
  slashes: '/ '.repeat(SIZE / 2),
  longTagName: '<' + 'a'.repeat(SIZE),
  longComponentName: '<A' + 'a'.repeat(SIZE),
  // an opener whose closer never comes: each rule sees a bounded window of the line
  caretBrackets: '[^'.repeat(SIZE / 2),
  regexClassOpeners: '(/['.repeat(SIZE / 3),
  cdataOpeners: '<![CDATA['.repeat(SIZE / 9),
};

describe('tokenizer on very long lines', () => {
  for (const [name, input] of Object.entries(adversarialLines)) {
    it(`highlights a 100 KB "${name}" line in every default language quickly`, () => {
      for (const language of tier1Languages.map((l) => l.name)) {
        let html = '';
        const ms = timed(() => {
          html = highlight(input, { language });
        });
        expect(html.length).toBeGreaterThan(input.length);
        expect(ms).toBeLessThan(3000);
      }
    }, 30_000);
  }

  it('every bundled language tokenizes 5 KB adversarial lines quickly', () => {
    const inputs = Object.values(adversarialLines).map((s) => s.slice(0, 5_000));
    const slow: string[] = [];
    for (const language of allLanguages) {
      const ms = timed(() => {
        for (const input of inputs) tokenize(input, language);
      });
      if (ms > 1000) slow.push(`${language.name}: ${Math.round(ms)}ms`);
    }
    expect(slow).toEqual([]);
  }, 60_000);
});

describe('language detection on adversarial input', () => {
  const inputs: Record<string, string> = {
    markdownLinkOpeners: '[a]('.repeat(SIZE / 4),
    imageLinkOpeners: '![a]('.repeat(SIZE / 5),
    brackets: '['.repeat(SIZE),
    braces: '{'.repeat(SIZE),
    underscores: '_a'.repeat(SIZE / 2),
    stars: '**a'.repeat(SIZE / 3),
  };

  for (const [name, input] of Object.entries(inputs)) {
    it(`detects a 100 KB "${name}" input quickly`, () => {
      const ms = timed(() => detectLanguage(input));
      expect(ms).toBeLessThan(3000);
    });
  }

  it('still detects markdown links and images', () => {
    const result = detectLanguage('# Title\n\nSee [the docs](https://x.dev) and ![logo](a.png).');
    expect(result.language).toBe('markdown');
  });
});
