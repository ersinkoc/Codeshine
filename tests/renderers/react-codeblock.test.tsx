/**
 * <CodeBlock> click handling (rendered with react-dom/server; the suite runs in Node)
 */

import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';
import { CodeBlock } from '../../src/renderers/react/index.js';
import type { CodeBlockProps } from '../../src/renderers/react/types.js';

type DivProps = { onClick: (event: unknown) => void; dangerouslySetInnerHTML: { __html: string } };

/** Renders CodeBlock once and returns its click handler and HTML. */
function mount(props: CodeBlockProps): DivProps & { html: string } {
  let div: DivProps | undefined;
  const Spy = () => {
    const element = CodeBlock(props) as ReactElement<DivProps>;
    div = element.props;
    return element;
  };
  renderToStaticMarkup(<Spy />);
  return { ...div!, html: div!.dangerouslySetInnerHTML.__html };
}

/** A click target inside line `n` of the markup: `closest()` answers from that line's attributes. */
function lineTarget(html: string, n: number) {
  const lineTags = [...html.matchAll(/<span class="cs-line(?: [^"]*)?"([^>]*)>/g)];
  const attributes = lineTags[n - 1]?.[1] ?? '';
  return {
    closest(selector: string) {
      const match = selector === '[data-line]' ? /data-line="([^"]*)"/.exec(attributes) : null;
      return match ? { getAttribute: () => match[1] } : null;
    },
  };
}

describe('CodeBlock onLineClick', () => {
  it('calls onLineClick with the clicked line number', () => {
    const calls: number[] = [];
    const { onClick, html } = mount({
      code: 'a\nb\nc',
      language: 'javascript',
      onLineClick: (line) => calls.push(line),
    });

    onClick({ target: lineTarget(html, 2) });
    onClick({ target: lineTarget(html, 3) });

    expect(calls).toEqual([2, 3]);
  });

  it('works for plain text too', () => {
    const calls: number[] = [];
    const { onClick, html } = mount({ code: 'x\ny', onLineClick: (line) => calls.push(line) });

    onClick({ target: lineTarget(html, 2) });

    expect(calls).toEqual([2]);
  });

  it('leaves the markup unchanged without onLineClick', () => {
    const { html } = mount({ code: 'a\nb', language: 'javascript' });

    expect(html).not.toContain('data-line');
  });
});

describe('CodeBlock callback errors', () => {
  const copyTarget = {
    closest: (selector: string) => (selector === '.cs-copy-button' ? {} : null),
  };

  it('logs a rejected async onCopy or onLineClick with console.error', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const copyError = new Error('onCopy failed');
      const lineError = new Error('onLineClick failed');
      mount({
        code: 'x',
        copyButton: true,
        // eslint-disable-next-line @typescript-eslint/no-misused-promises -- an async callback, as users pass one
        onCopy: async () => {
          throw copyError;
        },
      }).onClick({ target: copyTarget });
      const { onClick, html } = mount({
        code: 'x',
        // eslint-disable-next-line @typescript-eslint/no-misused-promises -- an async callback, as users pass one
        onLineClick: async () => {
          throw lineError;
        },
      });
      onClick({ target: lineTarget(html, 1) });
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(errorSpy).toHaveBeenCalledWith('[codeshine] onCopy rejected:', copyError);
      expect(errorSpy).toHaveBeenCalledWith('[codeshine] onLineClick rejected:', lineError);
    } finally {
      errorSpy.mockRestore();
    }
  });
});
