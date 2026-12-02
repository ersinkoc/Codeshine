/**
 * Tokenizer correctness on tricky inputs.
 */

import { describe, it, expect } from 'vitest';
import { tokenize, tokenizeLine } from '../../src/core/tokenizer.js';
import { Codeshine } from '../../src/core/engine.js';
import { defineLang } from '../../src/languages/define-lang.js';
import { javascript } from '../../src/languages/tier1/javascript.js';
import { typescript } from '../../src/languages/tier1/typescript.js';
import { jsx } from '../../src/languages/tier1/jsx.js';
import { tsx } from '../../src/languages/tier1/tsx.js';
import { vue } from '../../src/languages/tier6/vue.js';
import { html } from '../../src/languages/tier1/html.js';
import { markdown } from '../../src/languages/tier1/markdown.js';
import type { Token } from '../../src/core/types.js';

const ofType = (tokens: Token[], type: string) =>
  tokens.filter((t) => t.type === type).map((t) => t.value);

const joined = (tokens: Token[]) => tokens.map((t) => t.value).join('');

describe('regex literal vs division', () => {
  for (const language of [javascript, typescript, jsx, tsx]) {
    describe(language.name, () => {
      it('treats `a / b / c` as division', () => {
        const tokens = tokenize('const x = a / b / c;', language);
        expect(ofType(tokens, 'regexp')).toEqual([]);
        expect(ofType(tokens, 'operator')).toEqual(['=', '/', '/']);
      });

      it('treats division after a call, an index or a number as division', () => {
        for (const code of ['f(x) / 2 / y', 'arr[0] / 2 / y', '10 / 2 / y', 'this / 2 / y']) {
          expect(ofType(tokenize(code, language), 'regexp')).toEqual([]);
        }
      });

      it('still recognises regex literals in expression position', () => {
        const cases: Array<[string, string]> = [
          ['const re = /ab+c/gi;', '/ab+c/gi'],
          ['return /x/.test(s);', '/x/'],
          ['if (/^a/.test(s)) {}', '/^a/'],
          ['s.replace(/a\\/b/g, "")', '/a\\/b/g'],
          ['[/a/, /b/]', '/a/'],
          ['x = cond ? /a/ : /b/', '/a/'],
          ['/start/.test(line)', '/start/'],
          ['const re = /[/]+/;', '/[/]+/'],
        ];
        for (const [code, expected] of cases) {
          expect(ofType(tokenize(code, language), 'regexp')[0]).toBe(expected);
        }
      });

      it('keeps comments that start with a slash', () => {
        const tokens = tokenize('a / b // note', language);
        expect(ofType(tokens, 'comment')).toEqual(['// note']);
        expect(ofType(tokens, 'regexp')).toEqual([]);
      });
    });
  }
});

describe('template literals', () => {
  it('keeps nested template literals inside one interpolation', () => {
    const code = 'const s = `a ${`b ${c}`} d`;';
    const tokens = tokenize(code, javascript);

    expect(joined(tokens)).toBe(code);
    expect(ofType(tokens, 'interpolation')).toEqual(['${`b ${c}`}']);
    expect(ofType(tokens, 'string')).toEqual(['`a ', ' d`']);
  });

  it('carries an unterminated template literal across lines', () => {
    const code = 'const s = `line1\nline2\nline3`;\nconst y = 1;';
    const tokens = tokenize(code, javascript);

    expect(joined(tokens)).toBe(code);
    expect(tokens.filter((t) => t.line === 2 && t.value !== '\n').map((t) => t.type)).toEqual([
      'string',
    ]);
    expect(tokens.some((t) => t.line === 4 && t.type === 'keyword' && t.value === 'const')).toBe(
      true
    );
  });

  it('recognises interpolations on every line of a multi-line template literal', () => {
    for (const language of [javascript, typescript]) {
      const code = 'const s = `a ${x}\n  ${y}\n  ${"`"} b`; const n = 1;';
      const tokens = tokenize(code, language);

      expect(joined(tokens)).toBe(code);
      expect(
        tokens.filter((t) => t.type === 'interpolation').map((t) => `${t.line}:${t.value}`)
      ).toEqual(['1:${x}', '2:${y}', '3:${"`"}']);
      // The backtick inside `${"`"}` does not end the literal; ` b`` does.
      expect(tokens.some((t) => t.line === 3 && t.type === 'keyword' && t.value === 'const')).toBe(
        true
      );
    }
  });
});

describe('markdown fences', () => {
  const typeOf = (code: string, needle: string) =>
    tokenize(code, markdown).find((t) => t.value.includes(needle))?.type;

  it('opens a fence only at the start of a line', () => {
    expect(typeOf('Wrap code in ``` fences.\n\n# Heading', '# Heading')).toBe('keyword');
    expect(typeOf('The PID is in $$ here.\n\n# Heading', '# Heading')).toBe('keyword');
    expect(typeOf('a $$x^2$$ b', '$$x^2$$')).toBe('string');
  });

  it('closes a fence only at the start of a line', () => {
    const code = '```js\nconst s = "```";\n  ```\n\n# Heading';
    expect(joined(tokenize(code, markdown))).toBe(code);
    expect(typeOf(code, 'const s')).toBe('string');
    expect(typeOf(code, '# Heading')).toBe('keyword');
  });
});

describe('unterminated constructs', () => {
  it('ends an unterminated single-line string at the end of its line', () => {
    const tokens = tokenize('const s = "abc\nconst t = 1;', javascript);
    expect(ofType(tokens, 'string')).toEqual(['"abc']);
    expect(tokens.some((t) => t.line === 2 && t.value === 'const' && t.type === 'keyword')).toBe(
      true
    );
  });

  it('keeps an unterminated block comment open to the end of input', () => {
    const code = 'a /* open\nstill comment\nconst x = 1;';
    const tokens = tokenize(code, javascript);
    expect(joined(tokens)).toBe(code);
    expect(
      tokens.filter((t) => t.line > 1).every((t) => t.type === 'comment' || t.value === '\n')
    ).toBe(true);
  });
});

describe('line-start rules', () => {
  const md = (code: string) => tokenize(code, markdown).filter((t) => t.value.trim());

  it('matches bundled `^` rules only at the start of a line', () => {
    expect(md('Use C# or F# here').some((t) => t.type === 'keyword')).toBe(false);
    expect(md('a > b holds').some((t) => t.type === 'comment')).toBe(false);
    expect(md('x - y').some((t) => t.type === 'operator')).toBe(false);
  });

  it('still matches them at the start of a line and after indentation', () => {
    expect(md('# Title')[0]).toMatchObject({ type: 'keyword', value: '# Title' });
    expect(md('> quoted')[0]).toMatchObject({ type: 'comment' });
    expect(md('  - item')[0]).toMatchObject({ type: 'operator', value: '- ' });
  });

  it('applies a custom rule only at the line start when it sets lineStart', () => {
    const lang = defineLang({
      name: 'line-start-lang',
      patterns: [{ pattern: /^#\w+/, type: 'meta', lineStart: true }],
    });
    expect(ofType(tokenize('a #x', lang), 'meta')).toEqual([]);
    expect(ofType(tokenize('#x', lang), 'meta')).toEqual(['#x']);
  });
});

describe('custom patterns', () => {
  it('honours a ^ anchor as "at the current position"', () => {
    const lang = defineLang({
      name: 'anchored-lang',
      patterns: [{ pattern: /^#\w+/, type: 'meta' }],
    });
    expect(ofType(tokenize('a #x', lang), 'meta')).toEqual(['#x']);
  });
});

describe('embedded languages in a Codeshine instance', () => {
  it('resolves embedded languages from the instance registry', () => {
    const code = ['<script lang="ts">', 'let a: number = 1;', '</script>'].join('\n');
    // vue is not a tier-1 language and typescript is only in the instance
    // registry when highlight() has never run; the instance must use its own.
    const html = new Codeshine({ languages: [vue] }).highlight(code, { language: 'vue' });

    expect(html).toMatch(/<span class="cs-keyword"[^>]*>let<\/span>/);
    expect(html).toMatch(/<span class="cs-type"[^>]*>number<\/span>/);
  });

  it('prefers a language registered on the instance over the global one', () => {
    const customJs = defineLang({ name: 'javascript', keywords: ['zzz'], patterns: [] });
    const html = new Codeshine({ languages: [customJs] }).highlight('<script>zzz</script>', {
      language: 'html',
    });

    expect(html).toMatch(/<span class="cs-keyword"[^>]*>zzz<\/span>/);
  });

  it('tokenize() and tokenizeLine() accept a language resolver for embedded regions', () => {
    const inner = defineLang({ name: 'inner', keywords: ['zzz'], patterns: [] });
    const requested: string[] = [];
    const resolver = (name: string) => {
      requested.push(name);
      return inner;
    };

    const tokens = tokenize('<script>\nzzz\n</script>', html, resolver);
    expect(requested).toContain('javascript');
    expect(tokens.some((t) => t.line === 2 && t.type === 'keyword' && t.value === 'zzz')).toBe(
      true
    );

    const line = tokenizeLine('<script>zzz</script>', 1, html, undefined, resolver);
    expect(line.tokens.some((t) => t.type === 'keyword' && t.value === 'zzz')).toBe(true);
  });
});
