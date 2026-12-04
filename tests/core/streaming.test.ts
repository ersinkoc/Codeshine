/**
 * Tests for streaming highlighter
 */

import { describe, it, expect, vi } from 'vitest';
import {
  highlightStream,
  highlightWithProgress,
  createStreamingHighlighter,
  resolveChunkEnd,
} from '../../src/core/streaming.js';
import { highlight, ensureInitialized } from '../../src/core/highlighter.js';
import { getLanguage } from '../../src/languages/index.js';
import { Codeshine } from '../../src/core/engine.js';

// A single HTML page whose script section looks like JavaScript on its own.
const MIXED_DOC = [
  '<!DOCTYPE html>',
  '<html>',
  '<head>',
  '<title>Demo</title>',
  '</head>',
  '<body>',
  '<div class="app" id="root"></div>',
  '<script>',
  'const total = 0;',
  'let index = 1;',
  'function add(x, y) { return x + y; }',
  'console.log(add(index, total));',
  'const doubled = total * 2;',
  'let label = "sum";',
  'console.log(doubled, label);',
  'export default add;',
  '</script>',
  '</body>',
  '</html>',
].join('\n');

/**
 * Token class + text sequence of rendered HTML.
 * Line/wrapper spans contain nested spans, so `[^<]*` only matches leaf tokens;
 * whitespace-only tokens are dropped because chunk boundaries regroup them.
 */
function tokenSignature(html: string): string[] {
  const tokens: string[] = [];
  const pattern = /<span class="cs-([a-z-]+)"[^>]*>([^<]*)<\/span>/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html)) !== null) {
    const cls = match[1] ?? '';
    const text = match[2] ?? '';
    if (cls === 'line' || cls === 'line-content' || cls === 'codeblock') continue;
    if (text.trim() === '') continue;
    tokens.push(`${cls}:${text}`);
  }
  return tokens;
}

/**
 * Chunk ranges the stream produces: a chunk never ends inside a multi-line
 * construct (block comment, template literal, embedded `<script>`/`<style>`),
 * so it can run past `chunkSize`.
 */
function chunkRanges(lines: string[], chunkSize: number): Array<[number, number]> {
  ensureInitialized();
  const language = getLanguage('html');
  const ranges: Array<[number, number]> = [];
  let start = 0;
  while (start < lines.length) {
    const end = resolveChunkEnd(lines, start, Math.min(start + chunkSize, lines.length), language);
    ranges.push([start, end]);
    start = end;
  }
  return ranges;
}

describe('highlightStream', () => {
  it('should stream highlight in chunks', async () => {
    const code = 'line1\nline2\nline3\nline4\nline5';
    const chunks: string[] = [];

    for await (const chunk of highlightStream(code, {
      language: 'javascript',
      chunkSize: 2,
    })) {
      chunks.push(chunk);
    }

    expect(chunks.length).toBeGreaterThan(0);
  });

  it('should call onChunk callback', async () => {
    const code = 'line1\nline2\nline3';
    const onChunk = vi.fn();

    for await (const _chunk of highlightStream(code, {
      language: 'javascript',
      chunkSize: 1,
      onChunk,
    })) {
      // consume iterator
    }

    expect(onChunk).toHaveBeenCalled();
  });

  it('should terminate for non-positive chunk sizes', async () => {
    // Regression: chunkSize <= 0 left `processed` unchanged and streamed forever.
    for (const chunkSize of [0, -1]) {
      const chunks: string[] = [];
      for await (const chunk of highlightStream('a\nb\nc', { language: 'javascript', chunkSize })) {
        chunks.push(chunk);
      }
      expect(chunks).toHaveLength(1);
    }
  });

  it('should report progress', async () => {
    const code = 'line1\nline2\nline3\nline4';
    const progressValues: number[] = [];

    for await (const _chunk of highlightStream(code, {
      language: 'javascript',
      chunkSize: 1,
      onChunk: (_html, progress) => {
        progressValues.push(progress);
      },
    })) {
      // consume iterator
    }

    expect(progressValues[progressValues.length - 1]).toBe(100);
  });

  it('should use one detected language for every chunk', async () => {
    // Regression: autoDetect ran per chunk, so one stream rendered this page as
    // html, html, javascript, html.
    const lines = MIXED_DOC.split('\n');
    const ranges = chunkRanges(lines, 5);
    const chunks: string[] = [];

    for await (const html of highlightStream(MIXED_DOC, { autoDetect: true, chunkSize: 5 })) {
      chunks.push(html);
    }

    expect(chunks).toHaveLength(ranges.length);
    ranges.forEach(([start, end], i) => {
      expect(chunks[i]).toBe(
        highlight(lines.slice(start, end).join('\n'), {
          language: 'html',
          startLine: start + 1,
        })
      );
    });
    expect(ranges[ranges.length - 1]?.[1]).toBe(lines.length);
  });

  it('should stay consistent for every chunk size', async () => {
    for (const chunkSize of [1, 2, 3, 5, 7, 12]) {
      const lines = MIXED_DOC.split('\n');
      const ranges = chunkRanges(lines, chunkSize);
      const chunks: string[] = [];

      for await (const html of highlightStream(MIXED_DOC, { autoDetect: true, chunkSize })) {
        chunks.push(html);
      }

      expect(chunks).toHaveLength(ranges.length);
      ranges.forEach(([start, end], i) => {
        expect(chunks[i]).toBe(
          highlight(lines.slice(start, end).join('\n'), {
            language: 'html',
            startLine: start + 1,
          })
        );
      });
    }
  });

  it('should not split a block comment or template literal across chunks', async () => {
    // Regression: each chunk was tokenized from a clean state, so a chunk that
    // started inside a comment rendered it as identifiers, and an unterminated
    // template literal turned the rest of the file into one string.
    const code = [
      'const a = 1;',
      '/* header comment',
      '   first line',
      '   third line */',
      'const b = 2;',
      'const t = `alpha',
      '  gamma`;',
      'const c = 3;',
    ].join('\n');
    const whole = tokenSignature(highlight(code, { language: 'javascript' }));

    for (const chunkSize of [1, 2, 3, 4, 5]) {
      const chunks: string[] = [];
      for await (const html of highlightStream(code, { language: 'javascript', chunkSize })) {
        chunks.push(html);
      }
      expect(tokenSignature(chunks.join(''))).toEqual(whole);
    }
  });

  it('should keep chunks independent after an unterminated multi-line construct', async () => {
    const code = ['const a = `start', 'middle', 'const b = 2;'].join('\n');
    const chunks: string[] = [];
    for await (const html of highlightStream(code, { language: 'javascript', chunkSize: 1 })) {
      chunks.push(html);
    }
    expect(tokenSignature(chunks.join(''))).toEqual(
      tokenSignature(highlight(code, { language: 'javascript' }))
    );
  });

  it('should keep a blank line that ends a chunk', async () => {
    // Regression: highlight() drops a trailing empty line, so a chunk ending on
    // a blank line lost it and the streamed document was a line short.
    const code = ['const a = 1;', '', '', 'const b = 2;', '', 'const c = 3;'].join('\n');
    const lineCount = (html: string) => html.split('<span class="cs-line"').length - 1;
    const whole = lineCount(highlight(code, { language: 'javascript' }));

    for (const chunkSize of [1, 2, 3]) {
      const streamed = await highlightWithProgress(code, { language: 'javascript', chunkSize });
      let instance = '';
      for await (const html of new Codeshine().highlightStream(code, {
        language: 'javascript',
        chunkSize,
      })) {
        instance += html;
      }
      expect(lineCount(streamed)).toBe(whole);
      expect(lineCount(instance)).toBe(whole);
    }
  });

  it('should stream CRLF and plain-text documents like highlight()', async () => {
    const lf = 'a\n\n\nb\n// c\n';
    const crlf = lf.replace(/\n/g, '\r\n');
    const lineCount = (html: string) => (html.match(/class="cs-line[ "]/g) ?? []).length;

    for (const language of ['javascript', undefined]) {
      const whole = highlight(lf, { language });
      for (const chunkSize of [1, 2, 3]) {
        const streamed = await highlightWithProgress(lf, { language, chunkSize });
        expect(lineCount(streamed)).toBe(lineCount(whole));
        expect(await highlightWithProgress(crlf, { language, chunkSize })).toBe(streamed);
      }
    }
  });

  it('should resolve the language once for the class API too', async () => {
    const engine = new Codeshine({ defaultLanguage: 'javascript' });
    const lines = MIXED_DOC.split('\n');
    const ranges = chunkRanges(lines, 5);
    const chunks: string[] = [];

    for await (const html of engine.highlightStream(MIXED_DOC, {
      autoDetect: true,
      chunkSize: 5,
    })) {
      chunks.push(html);
    }

    expect(chunks).toHaveLength(ranges.length);
    ranges.forEach(([start, end], i) => {
      expect(chunks[i]).toBe(
        highlight(lines.slice(start, end).join('\n'), {
          language: 'html',
          startLine: start + 1,
        })
      );
    });
  });
});

describe('highlightWithProgress', () => {
  it('should return complete HTML', async () => {
    const code = 'const x = 1;';
    const html = await highlightWithProgress(code, { language: 'javascript' });

    expect(html).toContain('cs-codeblock');
  });

  it('should call progress callback', async () => {
    const code = 'line1\nline2';
    const onChunk = vi.fn();

    await highlightWithProgress(code, {
      language: 'javascript',
      chunkSize: 1,
      onChunk,
    });

    expect(onChunk).toHaveBeenCalled();
  });
});

describe('createStreamingHighlighter', () => {
  it('should create a streaming highlighter', () => {
    const streamer = createStreamingHighlighter();

    expect(streamer).toHaveProperty('highlight');
    expect(streamer).toHaveProperty('pause');
    expect(streamer).toHaveProperty('resume');
    expect(streamer).toHaveProperty('abort');
  });

  it('should stream highlight', async () => {
    const streamer = createStreamingHighlighter({ language: 'javascript' });
    const code = 'const x = 1;';
    const chunks: string[] = [];

    for await (const chunk of streamer.highlight(code)) {
      chunks.push(chunk);
    }

    expect(chunks.length).toBeGreaterThan(0);
  });

  it('should track paused state', () => {
    const streamer = createStreamingHighlighter();

    expect(streamer.isPaused).toBe(false);
    streamer.pause();
    expect(streamer.isPaused).toBe(true);
    streamer.resume();
    expect(streamer.isPaused).toBe(false);
  });

  it('should track aborted state', () => {
    const streamer = createStreamingHighlighter();

    expect(streamer.isAborted).toBe(false);
    streamer.abort();
    expect(streamer.isAborted).toBe(true);
  });

  it('should abort streaming', async () => {
    const streamer = createStreamingHighlighter({
      language: 'javascript',
      chunkSize: 1,
    });
    const code = 'line1\nline2\nline3\nline4\nline5';
    const chunks: string[] = [];

    // Abort after first chunk
    setTimeout(() => streamer.abort(), 0);

    for await (const chunk of streamer.highlight(code)) {
      chunks.push(chunk);
      if (chunks.length >= 2) break;
    }

    expect(chunks.length).toBeLessThanOrEqual(2);
  });

  it('should pause and resume streaming', async () => {
    const streamer = createStreamingHighlighter({
      language: 'javascript',
      chunkSize: 1,
    });
    const code = 'line1\nline2\nline3';
    const chunks: string[] = [];

    // Start paused, then resume after a short delay
    streamer.pause();
    setTimeout(() => streamer.resume(), 50);

    for await (const chunk of streamer.highlight(code)) {
      chunks.push(chunk);
    }

    expect(chunks.length).toBeGreaterThan(0);
  });

  it('should call onChunk callback during streaming', async () => {
    const onChunk = vi.fn();
    const streamer = createStreamingHighlighter({
      language: 'javascript',
      chunkSize: 1,
      onChunk,
    });
    const code = 'line1\nline2';

    for await (const _chunk of streamer.highlight(code)) {
      // consume
    }

    expect(onChunk).toHaveBeenCalled();
  });

  it('should handle empty code', async () => {
    const streamer = createStreamingHighlighter({ language: 'javascript' });
    const chunks: string[] = [];

    for await (const chunk of streamer.highlight('')) {
      chunks.push(chunk);
    }

    expect(chunks.length).toBe(1);
  });
});

describe('streamed line options', () => {
  const code = Array.from({ length: 12 }, (_, i) => `const a${i + 1} = ${i + 1};`).join('\n');
  const options = {
    language: 'javascript',
    chunkSize: 5,
    highlightLines: '2,6-7',
    focusLines: [[9, 10]] as Array<[number, number]>,
    diffLines: { added: [3], removed: [11], modified: [5] },
    highlightRanges: [{ line: 4, start: 0, end: 5 }],
  };
  const lineClasses = (html: string): string[] =>
    html
      .split('<span class="cs-line')
      .slice(1)
      .filter((part) => !part.startsWith('-'))
      .map((part) => part.split('"')[0]!.trim());
  const ranges = (html: string) => html.split('cs-range-highlighted').length - 1;

  async function collect(stream: AsyncGenerator<string>): Promise<string> {
    const parts: string[] = [];
    for await (const part of stream) parts.push(part);
    return parts.join('');
  }

  it('apply to document lines, not to the same line of every chunk', async () => {
    const single = highlight(code, options);
    const streams = await Promise.all([
      highlightWithProgress(code, options),
      collect(createStreamingHighlighter(options).highlight(code)),
      collect(new Codeshine().highlightStream(code, options)),
    ]);

    for (const html of streams) {
      expect(lineClasses(html)).toEqual(lineClasses(single));
      expect(ranges(html)).toBe(1);
    }
  });
});

describe('onChunk errors', () => {
  const code = 'const a = 1;\nconst b = 2;\nconst c = 3;';
  const streams = {
    highlightStream: (onChunk: () => void) =>
      highlightStream(code, { language: 'javascript', chunkSize: 1, onChunk }),
    createStreamingHighlighter: (onChunk: () => void) =>
      createStreamingHighlighter({ language: 'javascript', chunkSize: 1, onChunk }).highlight(code),
    'Codeshine#highlightStream': (onChunk: () => void) =>
      new Codeshine().highlightStream(code, { language: 'javascript', chunkSize: 1, onChunk }),
  };

  for (const [name, stream] of Object.entries(streams)) {
    it(`${name} rejects the iteration with the error of an async onChunk`, async () => {
      const error = new Error('onChunk failed');
      const onChunk = vi.fn(async () => {
        throw error;
      });

      const chunks: string[] = [];
      await expect(
        (async () => {
          for await (const chunk of stream(onChunk)) {
            chunks.push(chunk);
          }
        })()
      ).rejects.toBe(error);
      expect(onChunk).toHaveBeenCalledTimes(1);
      expect(chunks).toEqual([]);
    });
  }

  it('highlightWithProgress rejects with the error of an async onChunk', async () => {
    const error = new Error('onChunk failed');
    await expect(
      highlightWithProgress(code, {
        language: 'javascript',
        chunkSize: 1,
        // eslint-disable-next-line @typescript-eslint/no-misused-promises -- an async callback, as users pass one
        onChunk: async () => {
          throw error;
        },
      })
    ).rejects.toBe(error);
  });
});
