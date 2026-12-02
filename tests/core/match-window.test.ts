/**
 * The `matchWindow` option: how far ahead a rule looks on a long line.
 *
 * The default (2000) bounds the quadratic rescans of a long hostile line (see
 * tests/performance/adversarial*.test.ts, which run with the default); a
 * larger window keeps a long single token (a data-URI image) in one piece.
 */

import { describe, it, expect } from 'vitest';
import {
  tokenize,
  tokenizeLine,
  createDefaultState,
  DEFAULT_MATCH_WINDOW,
} from '../../src/core/tokenizer.js';
import { highlight } from '../../src/core/highlighter.js';
import {
  highlightStream,
  highlightWithProgress,
  createStreamingHighlighter,
} from '../../src/core/streaming.js';
import { Codeshine } from '../../src/core/engine.js';
import { getLanguage, tier1Languages } from '../../src/languages/index.js';
import type { LanguageDefinition } from '../../src/languages/types.js';
import type { HighlightOptions } from '../../src/core/types.js';

highlight('', { language: 'markdown' }); // registers the Tier 1 languages
const markdown = getLanguage('markdown') as LanguageDefinition;

// A Markdown image whose data URI is longer than the default window, on a line
// longer than the default window.
const DATA_URI = 'data:image/png;base64,' + 'iVBORw0KGgo'.repeat(300);
const IMAGE = `![logo](${DATA_URI})`;
const IMAGE_LINE = `See ${IMAGE} for the logo.`;
const IMAGE_DOC = ['# Logo', '', IMAGE_LINE, '', 'Done.', IMAGE_LINE].join('\n');

const RAISED = 8000;

function longestToken(line: string, matchWindow?: number): string {
  return tokenize(line, markdown, undefined, { matchWindow }).reduce(
    (longest, token) => (token.value.length > longest.length ? token.value : longest),
    ''
  );
}

async function collect(stream: AsyncGenerator<string, void, unknown>): Promise<string> {
  const chunks: string[] = [];
  for await (const chunk of stream) chunks.push(chunk);
  return chunks.join('');
}

describe('matchWindow default', () => {
  it('is 2000 and matches an explicit 2000', () => {
    expect(DEFAULT_MATCH_WINDOW).toBe(2000);
    const options: HighlightOptions = { language: 'markdown' };
    expect(highlight(IMAGE_DOC, { ...options, matchWindow: 2000 })).toBe(
      highlight(IMAGE_DOC, options)
    );
  });

  it('still splits a data-URI image longer than the window on a long line', () => {
    expect(IMAGE_LINE.length).toBeGreaterThan(DEFAULT_MATCH_WINDOW);
    expect(longestToken(IMAGE_LINE)).not.toBe(IMAGE);
  });
});

describe('matchWindow raised', () => {
  it('keeps a data-URI Markdown image longer than the default window as one token', () => {
    const tokens = tokenize(IMAGE_LINE, markdown, undefined, { matchWindow: RAISED });
    const image = tokens.find((token) => token.value.startsWith('!['));
    expect(image?.value).toBe(IMAGE);
    expect(image?.start).toBe(IMAGE_LINE.indexOf(IMAGE));
    expect(tokens.map((token) => token.value).join('')).toBe(IMAGE_LINE);
  });

  it('applies to tokenizeLine', () => {
    const { tokens } = tokenizeLine(IMAGE_LINE, 1, markdown, createDefaultState(), undefined, {
      matchWindow: RAISED,
    });
    expect(tokens.some((token) => token.value === IMAGE)).toBe(true);
  });

  it('flows through highlight()', () => {
    const raised = highlight(IMAGE_DOC, { language: 'markdown', matchWindow: RAISED });
    expect(raised).not.toBe(highlight(IMAGE_DOC, { language: 'markdown' }));
    expect(raised).toContain(`>${IMAGE}</span>`);
  });

  it('is a Codeshine instance default that a call can override', () => {
    const codeshine = new Codeshine({ matchWindow: RAISED });
    expect(codeshine.highlight(IMAGE_DOC, { language: 'markdown' })).toBe(
      highlight(IMAGE_DOC, { language: 'markdown', matchWindow: RAISED })
    );
    expect(codeshine.highlight(IMAGE_DOC, { language: 'markdown', matchWindow: 2000 })).toBe(
      new Codeshine().highlight(IMAGE_DOC, { language: 'markdown' })
    );
  });
});

describe('matchWindow: Infinity', () => {
  // Small inputs longer than the default window, where the window changes the
  // result or would be re-entered at every opener.
  const lines = [
    IMAGE_LINE,
    'Text **' + 'bold '.repeat(600) + '** text',
    '[^'.repeat(1200),
    '(/['.repeat(800),
    'var a=1;function b(c){return c/2+/x/.test(c)}'.repeat(60),
  ];

  it('reproduces the unbounded look-ahead (a window wider than the line)', () => {
    for (const language of tier1Languages) {
      for (const line of lines) {
        expect(line.length).toBeGreaterThan(DEFAULT_MATCH_WINDOW);
        const unbounded = tokenize(line, language, undefined, { matchWindow: Infinity });
        const wholeLine = tokenize(line, language, undefined, { matchWindow: line.length });
        expect(unbounded, `${language.name}: ${line.slice(0, 20)}`).toEqual(wholeLine);
      }
    }
  });

  it('finds a token longer than the default window', () => {
    expect(longestToken(IMAGE_LINE, Infinity)).toBe(IMAGE);
    const bold = '**' + 'bold '.repeat(600) + '**';
    const tokens = tokenize(`Text ${bold} text`, markdown, undefined, { matchWindow: Infinity });
    expect(tokens.some((token) => token.value === bold)).toBe(true);
  });

  it('is accepted by highlight()', () => {
    expect(highlight(IMAGE_DOC, { language: 'markdown', matchWindow: Infinity })).toBe(
      highlight(IMAGE_DOC, { language: 'markdown', matchWindow: RAISED })
    );
  });
});

describe('matchWindow through the streaming APIs', () => {
  const options = { language: 'markdown', matchWindow: RAISED, chunkSize: 2 };
  const expected = highlight(IMAGE_DOC, { language: 'markdown', matchWindow: RAISED });
  const image = `>${IMAGE}</span>`;

  it('highlightStream', async () => {
    const html = await collect(highlightStream(IMAGE_DOC, options));
    expect(html.split(image)).toHaveLength(3);
    const defaults = await collect(highlightStream(IMAGE_DOC, { language: 'markdown' }));
    expect(defaults).not.toContain(image);
    expect(expected.split(image)).toHaveLength(3);
  });

  it('highlightWithProgress', async () => {
    const html = await highlightWithProgress(IMAGE_DOC, options);
    expect(html.split(image)).toHaveLength(3);
  });

  it('createStreamingHighlighter', async () => {
    const html = await collect(createStreamingHighlighter(options).highlight(IMAGE_DOC));
    expect(html.split(image)).toHaveLength(3);
  });

  it('Codeshine#highlightStream, per call and as the instance default', async () => {
    const perCall = await collect(new Codeshine().highlightStream(IMAGE_DOC, options));
    expect(perCall.split(image)).toHaveLength(3);
    const instance = await collect(
      new Codeshine({ matchWindow: RAISED }).highlightStream(IMAGE_DOC, {
        language: 'markdown',
        chunkSize: 2,
      })
    );
    expect(instance).toBe(perCall);
  });
});

describe('matchWindow validation', () => {
  const invalid: unknown[] = [0, -1, -Infinity, NaN, 1.5, '2000', null];
  const message = /^matchWindow must be a positive integer or Infinity, got /;

  it.each(invalid)('rejects %s', (value) => {
    const matchWindow = value as number;
    expect(() => tokenize('a', markdown, undefined, { matchWindow })).toThrow(RangeError);
    expect(() => tokenize('a', markdown, undefined, { matchWindow })).toThrow(message);
    expect(() => tokenizeLine('a', 1, markdown, undefined, undefined, { matchWindow })).toThrow(
      message
    );
    expect(() => highlight('a', { language: 'markdown', matchWindow })).toThrow(message);
    // also without a language (plain text never tokenizes)
    expect(() => highlight('a', { matchWindow })).toThrow(message);
    expect(() => new Codeshine({ matchWindow })).toThrow(message);
    expect(() => new Codeshine().highlight('a', { language: 'markdown', matchWindow })).toThrow(
      message
    );
  });

  it('names the rejected value', () => {
    expect(() => highlight('a', { matchWindow: 0 })).toThrow(
      'matchWindow must be a positive integer or Infinity, got 0'
    );
    expect(() => highlight('a', { matchWindow: '2000' as unknown as number })).toThrow(
      'matchWindow must be a positive integer or Infinity, got string'
    );
  });

  it('rejects in the streaming APIs before the first chunk', async () => {
    const options = { language: 'markdown', matchWindow: -5 };
    await expect(highlightStream('a', options).next()).rejects.toThrow(message);
    await expect(highlightWithProgress('a', options)).rejects.toThrow(message);
    await expect(createStreamingHighlighter(options).highlight('a').next()).rejects.toThrow(
      message
    );
    await expect(new Codeshine().highlightStream('a', options).next()).rejects.toThrow(message);
  });

  it('accepts 1 and Infinity', () => {
    expect(() => highlight('a b', { language: 'markdown', matchWindow: 1 })).not.toThrow();
    expect(() => highlight('a b', { language: 'markdown', matchWindow: Infinity })).not.toThrow();
  });
});
