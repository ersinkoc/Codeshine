/**
 * Option handling shared by highlight() and the Codeshine class.
 */

import { describe, it, expect } from 'vitest';
import { highlight } from '../../src/core/highlighter.js';
import { Codeshine } from '../../src/core/engine.js';
import { expandTabs } from '../../src/utils/tabs.js';
import { defineLang } from '../../src/languages/define-lang.js';
import type { Transformer } from '../../src/core/types.js';

describe('expandTabs', () => {
  it('returns the input unchanged without a usable tab size', () => {
    expect(expandTabs('\ta', undefined)).toBe('\ta');
    expect(expandTabs('\ta', 0)).toBe('\ta');
    expect(expandTabs('\ta', -2)).toBe('\ta');
    expect(expandTabs('\ta', Number.NaN)).toBe('\ta');
  });

  it('advances to the next tab stop and resets the column on newlines', () => {
    expect(expandTabs('\tx', 4)).toBe('    x');
    expect(expandTabs('ab\tx', 4)).toBe('ab  x');
    expect(expandTabs('abcd\tx', 4)).toBe('abcd    x');
    expect(expandTabs('ab\n\tx', 4)).toBe('ab\n    x');
    expect(expandTabs('ab\r\tx', 2)).toBe('ab\r  x');
  });

  it('clamps very large tab sizes', () => {
    expect(expandTabs('\t', 10_000)).toBe(' '.repeat(256));
  });

  it('is applied by highlight() and the Codeshine class', () => {
    expect(highlight('\tx', { language: 'javascript', tabSize: 2 })).toContain(
      '<span class="cs-plain">  </span>'
    );
    expect(new Codeshine().highlight('\tx', { language: 'javascript', tabSize: 2 })).toContain(
      '<span class="cs-plain">  </span>'
    );
  });
});

describe('autoDetect', () => {
  it('highlight() uses the detected language', () => {
    const html = highlight('interface A { b: string }\ntype C = A;', { autoDetect: true });
    expect(html).toMatch(/<span class="cs-keyword"[^>]*>interface<\/span>/);
  });

  it('highlight() falls back to plain text when nothing is detected', () => {
    const html = highlight('just some words', { autoDetect: true });
    expect(html).toContain('<span class="cs-plain">just some words</span>');
  });

  it('the Codeshine class uses the detected language', () => {
    const html = new Codeshine().highlight('interface A { b: string }\ntype C = A;', {
      autoDetect: true,
    });
    expect(html).toMatch(/<span class="cs-keyword"[^>]*>interface<\/span>/);
  });

  it('the Codeshine class falls back to its default language', () => {
    const html = new Codeshine({ defaultLanguage: 'javascript' }).highlight('let a', {
      autoDetect: true,
    });
    expect(html).toMatch(/<span class="cs-keyword"[^>]*>let<\/span>/);
  });
});

describe('Codeshine transformers and diff lines', () => {
  const upper: Transformer = { name: 'upper', pre: (code) => code.toUpperCase() };

  it('runs per-call transformers and plugin transformers', () => {
    const codeshine = new Codeshine({
      plugins: [
        { name: 'p', version: '1', transformers: [{ name: 'mark', post: (h) => `${h}<!--p-->` }] },
      ],
    });
    const html = codeshine.highlight('abc', { language: 'javascript', transformers: [upper] });
    expect(html).toContain('ABC');
    expect(html.endsWith('<!--p-->')).toBe(true);
  });

  it('renders diff lines for highlighted and plain text output', () => {
    const codeshine = new Codeshine();
    const options = { diffLines: { added: [1], removed: [2], modified: [3] } };

    for (const language of ['javascript', 'not-a-language']) {
      const html = codeshine.highlight('a\nb\nc', { ...options, language });
      expect(html).toContain('cs-line-diff-added');
      expect(html).toContain('cs-line-diff-removed');
      expect(html).toContain('cs-line-diff-modified');
    }
  });

  it('streams with a default and an invalid chunk size', async () => {
    const codeshine = new Codeshine();
    const code = Array.from({ length: 150 }, (_, i) => `const v${i} = ${i};`).join('\n');

    const chunks: string[] = [];
    for await (const chunk of codeshine.highlightStream(code, { language: 'javascript' })) {
      chunks.push(chunk);
    }
    expect(chunks).toHaveLength(2);

    const invalid: string[] = [];
    for await (const chunk of codeshine.highlightStream(code, {
      language: 'javascript',
      chunkSize: 0,
    })) {
      invalid.push(chunk);
    }
    expect(invalid).toHaveLength(2);

    const plain: string[] = [];
    for await (const chunk of codeshine.highlightStream('a\nb', {})) {
      plain.push(chunk);
    }
    expect(plain.join('')).toContain('cs-plain');
  });
});

describe('string definitions declared with RegExp delimiters', () => {
  it('matches regex string starts and ends at the current position', () => {
    const lang = defineLang({
      name: 'regex-strings',
      patterns: [],
      strings: [{ start: /q\{/, end: /\}/ }],
    });

    const html = highlight('x q{abc} y', { language: 'regex-strings' });
    // Unregistered: plain text.
    expect(html).toContain('x q{abc} y');

    const codeshine = new Codeshine({ languages: [lang] });
    expect(codeshine.highlight('x q{abc} y', { language: 'regex-strings' })).toMatch(
      /<span class="cs-string"[^>]*>q\{abc\}<\/span>/
    );
  });
});
