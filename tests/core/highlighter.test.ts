/**
 * Tests for core highlighter
 */

import { describe, it, expect } from 'vitest';
import { highlight, highlightAsync } from '../../src/core/highlighter.js';
import { tokenize } from '../../src/core/tokenizer.js';
import { Codeshine } from '../../src/core/engine.js';
import { getLanguage } from '../../src/languages/index.js';

describe('highlight', () => {
  it('should highlight JavaScript code', () => {
    const code = 'const x = 42;';
    const html = highlight(code, { language: 'javascript' });

    expect(html).toContain('cs-codeblock');
    expect(html).toContain('const');
    expect(html).toContain('42');
  });

  it('should apply theme', () => {
    const code = 'const x = 1;';
    const html = highlight(code, {
      language: 'javascript',
      theme: 'github-dark',
    });

    expect(html).toContain('background');
    expect(html).toContain('#0d1117');
  });

  it('should show line numbers when enabled', () => {
    const code = 'line 1\nline 2\nline 3';
    const html = highlight(code, {
      language: 'javascript',
      lineNumbers: true,
    });

    expect(html).toContain('cs-line-number');
    expect(html).toContain('1');
    expect(html).toContain('2');
    expect(html).toContain('3');
  });

  it('should start line numbers from specified number', () => {
    const code = 'line 1\nline 2';
    const html = highlight(code, {
      language: 'javascript',
      lineNumbers: true,
      startLine: 10,
    });

    expect(html).toContain('10');
    expect(html).toContain('11');
  });

  it('should highlight specified lines', () => {
    const code = 'line 1\nline 2\nline 3';
    const html = highlight(code, {
      language: 'javascript',
      highlightLines: [2],
    });

    expect(html).toContain('cs-line-highlighted');
  });

  it('should apply focus mode', () => {
    const code = 'line 1\nline 2\nline 3';
    const html = highlight(code, {
      language: 'javascript',
      focusLines: [2],
    });

    expect(html).toContain('cs-line-focused');
    expect(html).toContain('cs-line-dimmed');
  });

  it('should apply diff markers', () => {
    const code = 'line 1\nline 2\nline 3';
    const html = highlight(code, {
      language: 'javascript',
      diffLines: {
        added: [1],
        removed: [2],
        modified: [3],
      },
    });

    expect(html).toContain('cs-line-diff-added');
    expect(html).toContain('cs-line-diff-removed');
    expect(html).toContain('cs-line-diff-modified');
  });

  it('should show copy button when enabled', () => {
    const code = 'const x = 1;';
    const html = highlight(code, {
      language: 'javascript',
      copyButton: true,
    });

    expect(html).toContain('cs-copy-button');
  });

  it('should show language badge when enabled', () => {
    const code = 'const x = 1;';
    const html = highlight(code, {
      language: 'javascript',
      showLanguageBadge: true,
    });

    expect(html).toContain('cs-language-badge');
    expect(html).toContain('JavaScript');
  });

  it('should show filename when provided', () => {
    const code = 'const x = 1;';
    const html = highlight(code, {
      language: 'javascript',
      filename: 'example.js',
    });

    expect(html).toContain('cs-filename');
    expect(html).toContain('example.js');
  });

  it('should apply max height', () => {
    const code = 'const x = 1;';
    const html = highlight(code, {
      language: 'javascript',
      maxHeight: '400px',
    });

    expect(html).toContain('max-height:400px');
    expect(html).toContain('overflow-y:auto');
  });

  it('should handle collapsible', () => {
    const code = 'const x = 1;';
    const html = highlight(code, {
      language: 'javascript',
      collapsible: true,
    });

    expect(html).toContain('cs-collapsible');
    expect(html).toContain('cs-collapse-toggle');
  });

  it('should return plain text for unknown language', () => {
    const code = 'some plain text';
    const html = highlight(code);

    expect(html).toContain('cs-codeblock');
    expect(html).toContain('some plain text');
  });

  it('should handle empty code', () => {
    const html = highlight('', { language: 'javascript' });

    expect(html).toContain('cs-codeblock');
  });

  it('should escape HTML special characters in text content', () => {
    // When highlighting as JS, angle brackets in strings should be escaped
    const code = 'const x = "<div>test</div>";';
    const html = highlight(code, { language: 'javascript' });

    // The angle brackets should be escaped in the output
    expect(html).toContain('&lt;div&gt;');
    expect(html).toContain('&lt;/div&gt;');
  });
});

describe('highlightAsync', () => {
  it('should return a promise', async () => {
    const code = 'const x = 1;';
    const result = highlightAsync(code, { language: 'javascript' });

    expect(result).toBeInstanceOf(Promise);
  });

  it('should resolve to highlighted HTML', async () => {
    const code = 'const x = 1;';
    const html = await highlightAsync(code, { language: 'javascript' });

    expect(html).toContain('cs-codeblock');
    expect(html).toContain('const');
  });
});

describe('theme resolution', () => {
  it('should fallback to default theme for unknown theme string', () => {
    const code = 'const x = 1;';
    const html = highlight(code, {
      language: 'javascript',
      theme: 'non-existent-theme-xyz',
    });

    // Should still render with default theme (githubDark fallback)
    expect(html).toContain('cs-codeblock');
    expect(html).toContain('background');
  });

  it('should use theme object directly', () => {
    const code = 'const x = 1;';
    const customTheme = {
      name: 'custom',
      type: 'dark' as const,
      colors: {
        background: '#123456',
        foreground: '#ffffff',
        lineNumber: '#888888',
        lineNumberActive: '#ffffff',
        lineHighlight: 'rgba(255,255,255,0.1)',
        selection: 'rgba(255,255,255,0.2)',
        cursor: '#ffffff',
        gutterBackground: '#123456',
        gutterBorder: '#123456',
        diffAddedBackground: 'rgba(0,255,0,0.1)',
        diffAddedText: '#00ff00',
        diffRemovedBackground: 'rgba(255,0,0,0.1)',
        diffRemovedText: '#ff0000',
        diffModifiedBackground: 'rgba(255,255,0,0.1)',
        diffModifiedText: '#ffff00',
        focusDimmed: 'rgba(255,255,255,0.4)',
        wordHighlight: 'rgba(255,255,0,0.3)',
        border: '#333333',
        badgeBackground: '#333333',
        badgeText: '#ffffff',
        buttonBackground: '#333333',
        buttonText: '#ffffff',
        buttonHover: '#444444',
        scrollbar: 'rgba(255,255,255,0.2)',
        scrollbarHover: 'rgba(255,255,255,0.3)',
        tokens: {
          keyword: '#ff0000',
          string: '#00ff00',
          number: '#0000ff',
          comment: '#888888',
          operator: '#ffffff',
          punctuation: '#ffffff',
          function: '#ffff00',
          variable: '#00ffff',
          class: '#ff00ff',
          type: '#ff00ff',
          constant: '#0000ff',
          property: '#00ffff',
          attribute: '#00ffff',
          tag: '#ff0000',
          regexp: '#00ff00',
          escape: '#ffff00',
          interpolation: '#ff0000',
          meta: '#ff00ff',
          invalid: '#ff0000',
        },
      },
      fonts: {
        family: 'monospace',
        size: '14px',
        lineHeight: 1.5,
        weight: 400,
      },
      spacing: {
        padding: '16px',
        lineNumberWidth: '40px',
        gutterPadding: '8px',
      },
      borders: {
        radius: '8px',
        width: '1px',
      },
    };

    const html = highlight(code, {
      language: 'javascript',
      theme: customTheme,
    });

    expect(html).toContain('#123456');
  });
});

describe('line breaks', () => {
  const lineCount = (html: string) => (html.match(/class="cs-line[ "]/g) ?? []).length;

  it('renders CRLF input exactly like LF input', () => {
    const lf = 'const a = 1; // c\nlet b = "s";\n/* m\n */ x\n';
    const crlf = lf.replace(/\n/g, '\r\n');
    const options = { lineNumbers: true, highlightLines: [2] };

    for (const language of ['javascript', 'markdown', undefined]) {
      const html = highlight(crlf, { ...options, language });
      expect(html).not.toContain('\r');
      expect(html).toBe(highlight(lf, { ...options, language }));
    }
  });

  it('keeps the CR of a CRLF break in the newline token only', () => {
    const code = 'a // c\r\n/* x\r\n*/\r\n';
    const tokens = tokenize(code, getLanguage('javascript')!);

    expect(tokens.filter((t) => t.value.includes('\r')).map((t) => t.value)).toEqual([
      '\r\n',
      '\r\n',
      '\r\n',
    ]);
    expect(tokens.map((t) => t.value).join('')).toBe(code);
  });

  it('renders the same lines for a trailing newline with or without a language', () => {
    for (const code of ['a\nb\n', 'a\nb\n\n', '\n', 'a\n\nb']) {
      const withLanguage = lineCount(highlight(code, { language: 'javascript' }));
      expect(lineCount(highlight(code))).toBe(withLanguage);
      expect(lineCount(new Codeshine().highlight(code))).toBe(withLanguage);
    }
    expect(lineCount(highlight('a\nb\n'))).toBe(2);
  });
});
