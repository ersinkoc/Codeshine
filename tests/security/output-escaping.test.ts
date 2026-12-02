/**
 * Regression tests: everything caller-supplied that reaches the rendered HTML
 * must be escaped for the context it lands in.
 */

import { describe, it, expect } from 'vitest';
import { highlight } from '../../src/core/highlighter.js';
import { Codeshine } from '../../src/core/engine.js';
import { defineTheme } from '../../src/themes/define-theme.js';

const PAYLOAD = '<img src=x onerror=alert(1)>';

describe('language badge', () => {
  it('escapes an unknown language name (e.g. a markdown fence info string)', () => {
    const html = highlight('x', { language: PAYLOAD, showLanguageBadge: true });

    expect(html).not.toContain('<img');
    expect(html).toContain(
      '<span class="cs-language-badge">&lt;img src=x onerror=alert(1)&gt;</span>'
    );
  });

  it('escapes the badge rendered by a Codeshine instance', () => {
    const html = new Codeshine().highlight('x', {
      language: '"><script>alert(1)</script>',
      showLanguageBadge: true,
    });

    expect(html).not.toContain('<script>');
    expect(html).toContain('&quot;&gt;&lt;script&gt;');
  });

  it('does not read display names from Object.prototype', () => {
    const html = highlight('x', { language: 'constructor', showLanguageBadge: true });

    expect(html).toContain('<span class="cs-language-badge">Constructor</span>');
    expect(html).not.toContain('native code');
  });

  it('keeps the display names of known languages', () => {
    const html = highlight('x', { language: 'cpp', showLanguageBadge: true });
    expect(html).toContain('<span class="cs-language-badge">C++</span>');
  });
});

describe('style attributes', () => {
  it('keeps a theme font family with double quotes inside the style attribute', () => {
    const theme = defineTheme({
      name: 'quoted-font',
      type: 'dark',
      fonts: { family: '"Fira Code", monospace', size: '14px', lineHeight: 1.5, weight: 400 },
    });

    const html = highlight('x', { language: 'javascript', theme });

    expect(html).toContain('font-family:&quot;Fira Code&quot;, monospace;');
    // The <pre> start tag has exactly the class and style attributes.
    expect(html).toMatch(/^<pre class="[^"]*" style="[^"]*">/);
  });

  it('cannot break out of the style attribute through maxHeight', () => {
    const html = highlight('x', {
      language: 'javascript',
      maxHeight: '10px" onmouseover="alert(1)',
    });

    expect(html).not.toContain('" onmouseover="');
    expect(html).toContain('max-height:10px&quot; onmouseover=&quot;alert(1)');
  });

  it('cannot break out of a token style attribute through a theme color', () => {
    const theme = defineTheme({
      name: 'evil-colors',
      type: 'dark',
      colors: { tokens: { keyword: 'red" onclick="alert(1)' } },
    });

    const html = highlight('const', { language: 'javascript', theme });

    expect(html).not.toContain('" onclick="');
    expect(html).toContain('style="color:red&quot; onclick=&quot;alert(1)"');
  });

  it('leaves the default single-quoted font family untouched', () => {
    const html = highlight('x', { language: 'javascript' });
    expect(html).toContain("font-family:'Fira Code', 'Consolas', 'Monaco', monospace;");
  });
});

describe('code content', () => {
  it('escapes script tags, ampersands and quotes in highlighted code', () => {
    const code = '</code></pre><script>alert("x&y")</script>';
    for (const language of ['javascript', 'html', 'markdown', 'unknown-language']) {
      const html = highlight(code, { language });
      expect(html).not.toContain('<script>');
      expect(html).not.toContain('</pre><');
      expect(html).not.toMatch(/&(?!amp;|lt;|gt;|quot;|#39;)/);
    }
  });

  it('escapes the filename', () => {
    const html = highlight('x', { filename: '<b>"a&b"</b>' });
    expect(html).toContain(
      '<span class="cs-filename">&lt;b&gt;&quot;a&amp;b&quot;&lt;/b&gt;</span>'
    );
  });
});

describe('highlightRanges', () => {
  const textOf = (html: string) => html.replace(/<[^>]+>/g, '');

  it('ignores an inverted range instead of duplicating text', () => {
    const html = highlight('abcdef', {
      language: 'javascript',
      highlightRanges: [{ line: 1, start: 4, end: 2 }],
    });

    expect(textOf(html)).toBe('abcdef');
    expect(html).not.toContain('cs-range-highlighted');
  });

  it('ignores an empty range', () => {
    const html = highlight('abcdef', {
      language: 'javascript',
      highlightRanges: [{ line: 1, start: 3, end: 3 }],
    });

    expect(textOf(html)).toBe('abcdef');
    expect(html).not.toContain('cs-range-highlighted');
  });

  it('clamps ranges that run past either end of the line', () => {
    const html = highlight('abcdef', {
      language: 'javascript',
      highlightRanges: [{ line: 1, start: -5, end: 100 }],
    });

    expect(textOf(html)).toBe('abcdef');
    expect(html).toContain('<span class="cs-range-highlighted">');
  });

  it('highlights a range that ends exactly at the last column', () => {
    const html = highlight('const abc', {
      language: 'javascript',
      highlightRanges: [{ line: 1, start: 6, end: 9 }],
    });

    expect(textOf(html)).toBe('const abc');
    expect(html).toMatch(/cs-range-highlighted"><span class="cs-variable"[^>]*>abc<\/span>/);
  });
});
