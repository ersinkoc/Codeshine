/**
 * README examples, verbatim. Every ```javascript / ```tsx block of README.md is
 * reproduced below between `README` markers (imports omitted: they are hoisted
 * to the top of this file and checked against the package entries) and run.
 * Names a block uses without defining (`code`, `container`, `largeCode`, ...)
 * are declared just before it, and `document` is a local stand-in because the
 * suite runs in Node. React examples render with react-dom/server.
 *
 * The drift guard at the bottom fails when a README block changes without this
 * file being updated.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToString } from 'react-dom/server';
import * as main from '../../src/index';
import * as react from '../../src/renderers/react/index';
import * as languages from '../../src/languages/index';
import {
  highlight,
  themes,
  Codeshine,
  registerLanguage,
  highlightStream,
  detectLanguage,
} from '../../src/index';
import { python, rust } from '../../src/languages/index';
import { CodeBlock, useHighlight } from '../../src/renderers/react/index';

// vitest runs from the package root
const readmePath = resolve(process.cwd(), 'README.md');
const thisFile = resolve(process.cwd(), 'tests/readme/readme-examples.test.tsx');

/** A `document` with one element, enough for `document.getElementById('code').innerHTML = …`. */
function fakeDocument() {
  const element = { innerHTML: '' };
  return { element, getElementById: (_id: string) => element };
}

const text = (html: string) => html.replace(/<[^>]*>/g, '');

const tsSample = `interface User {
  name: string;
}
const user: User = { name: 'Ada' };
const greeting = \`Hello, \${user.name}\`;
console.log(greeting);`;

describe('README examples', () => {
  it('Quick Start', () => {
    const document = fakeDocument();
    // README:begin
    const html = highlight(`
function greet(name) {
  return \`Hello, \${name}!\`;
}
`, { language: 'javascript' });

    document.getElementById('code').innerHTML = html;
    // README:end
    expect(document.element.innerHTML).toBe(html);
    expect(html).toContain('<span class="cs-keyword" style="color:#ff7b72">function</span>');
    expect(html).toContain('cs-interpolation');
    expect(text(html)).toContain('function greet(name) {');
  });

  it('With Options', () => {
    const code = tsSample;
    // README:begin
    const html = highlight(code, {
      language: 'typescript',
      theme: themes.dracula,
      lineNumbers: true,
      highlightLines: [2, 3], // range strings ('1-5') expand to at most MAX_RANGE_LINES
      copyButton: true,
      showLanguageBadge: true,
      filename: 'example.ts'
    });
    // README:end
    expect(html).toContain(`background:${themes.dracula.colors.background}`);
    expect(html.match(/<span class="cs-line-number">/g)).toHaveLength(6);
    expect(html.match(/cs-line cs-line-highlighted/g)).toHaveLength(2);
    expect(html).toContain('<span class="cs-filename">example.ts</span>');
    expect(html).toContain('<span class="cs-language-badge">TypeScript</span>');
    expect(html).toContain('<button class="cs-copy-button" type="button">');
  });

  it('React Integration', () => {
    // README:begin
    // Simple usage
    function App() {
      return (
        <CodeBlock
          code={`console.log('Hello!');`}
          language="javascript"
          theme="dracula"
          lineNumbers
          copyButton
        />
      );
    }

    // With hook
    function Editor({ code }: { code: string }) {
      const { html } = useHighlight(code, { language: 'js', theme: 'github-dark' });

      return <div dangerouslySetInnerHTML={{ __html: html }} />;
    }
    // README:end
    const app = renderToString(<App />);
    expect(app).toContain(themes.dracula.colors.background);
    expect(app).toContain('<span class="cs-line-number">1</span>');
    expect(app).toContain('<button class="cs-copy-button" type="button">');
    expect(app).toContain('>console</span>');

    const editor = renderToString(<Editor code="const x = 1;" />);
    expect(editor).toContain(`background:${themes.githubDark.colors.background}`);
    expect(editor).toContain('>const</span>');
  });

  it('Themes', () => {
    const code = 'const x = 1;';
    // README:begin
    // Use built-in theme
    const codeshine = new Codeshine({
      theme: themes.tokyoNight
    });

    // Or by name
    const html = highlight(code, {
      language: 'js',
      theme: 'tokyo-night'
    });
    // README:end
    const background = `background:${themes.tokyoNight.colors.background}`;
    expect(html).toContain(background);
    expect(codeshine.highlight(code, { language: 'js' })).toContain(background);
  });

  it('Supported Languages', () => {
    // README:begin
    registerLanguage(python);
    registerLanguage(rust);
    highlight('def f(): pass', { language: 'python' });
    // README:end
    expect(highlight('def f(): pass', { language: 'python' })).toContain('>def</span>');
    expect(highlight('fn main() {}', { language: 'rust' })).toContain('>fn</span>');
  });

  it('Diff View', () => {
    // README:begin
    const code = `function add(a, b) {
  return a - b;
  return a + b;
}`;

    const html = highlight(code, {
      language: 'javascript',
      diffLines: { removed: [2], added: [3] }
    });
    // README:end
    const lines = html.split(/(?=<span class="cs-line[" ])/).slice(1);
    expect(lines.map((line) => /^<span class="([^"]*)"/.exec(line)?.[1])).toEqual([
      'cs-line',
      'cs-line cs-line-diff-removed',
      'cs-line cs-line-diff-added',
      'cs-line',
    ]);
    // the diff gutter shows the marker in front of the unchanged source line
    expect(text(lines[1] ?? '')).toBe('-  return a - b;');
    expect(text(lines[2] ?? '')).toBe('+  return a + b;');
  });

  it('Line Highlighting & Focus', () => {
    const code = ['a = 1', 'b = 2', 'c = 3', 'd = 4', 'e = 5', 'f = 6', 'g = 7', 'h = 8'].join(
      '\n'
    );
    // README:begin
    const html = highlight(code, {
      language: 'python',
      highlightLines: [1, 3, '5-7'],
      focusLines: [3, 4, 5], // Dim everything except these
    });
    // README:end
    const classes = [...html.matchAll(/<span class="(cs-line(?: [\w-]+)*)"/g)].map((m) => m[1]);
    expect(classes).toEqual([
      'cs-line cs-line-highlighted cs-line-dimmed',
      'cs-line cs-line-dimmed',
      'cs-line cs-line-highlighted cs-line-focused',
      'cs-line cs-line-focused',
      'cs-line cs-line-highlighted cs-line-focused',
      'cs-line cs-line-highlighted cs-line-dimmed',
      'cs-line cs-line-highlighted cs-line-dimmed',
      'cs-line cs-line-dimmed',
    ]);
  });

  it('Streaming (Large Files)', async () => {
    const largeCode = Array.from({ length: 120 }, (_, i) => `const v${i} = ${i};`).join('\n');
    const container = { innerHTML: '' };
    const chunks: string[] = [];
    for await (const chunk of highlightStream(largeCode, { language: 'javascript', chunkSize: 50 })) {
      chunks.push(chunk);
    }
    // README:begin
    for await (const chunk of highlightStream(largeCode, {
      language: 'javascript',
      chunkSize: 50
    })) {
      container.innerHTML += chunk;
    }
    // README:end
    expect(chunks).toHaveLength(3); // 50 + 50 + 20 lines
    expect(container.innerHTML).toBe(chunks.join(''));
    expect(container.innerHTML.match(/>const</g)).toHaveLength(120);
  });

  it('Long Lines', () => {
    const uri = `data:image/png;base64,${'A'.repeat(3000)}`;
    const markdownWithDataUris = `${'word '.repeat(500)}![logo](${uri})`;
    // README:begin
    highlight(markdownWithDataUris, { language: 'markdown', matchWindow: 20000 });

    // Instance default, overridable per call; also honoured by every streaming API
    const codeshine = new Codeshine({ matchWindow: 20000 });
    // README:end
    const tokenTexts = (html: string) => [...html.matchAll(/<span class="cs-[\w-]+"[^>]*>([^<]*)<\/span>/g)].map((m) => m[1]);
    // Default window (2,000): the 3 KB link is split; with 20,000 it stays one token
    expect(tokenTexts(highlight(markdownWithDataUris, { language: 'markdown' }))).not.toContain(
      `![logo](${uri})`
    );
    expect(
      tokenTexts(highlight(markdownWithDataUris, { language: 'markdown', matchWindow: 20000 }))
    ).toContain(`![logo](${uri})`);
    expect(tokenTexts(codeshine.highlight(markdownWithDataUris, { language: 'markdown' }))).toContain(
      `![logo](${uri})`
    );
  });

  it('Auto Detection', () => {
    const logs: unknown[] = [];
    const console = { log: (value: unknown) => logs.push(value) };
    // a shebang decides with 0.95 confidence; without one the score comes from keyword patterns
    const unknownCode = '#!/usr/bin/env python3\nprint("hello")\n';
    // README:begin
    const result = detectLanguage(unknownCode);
    console.log(result); // { language: 'python', confidence: 0.95 }
    // README:end
    expect(logs).toEqual([{ language: 'python', confidence: 0.95 }]);
    expect(detectLanguage('def greet(name):\n    print(name)\n').language).toBe('python');
  });

  it('Custom Plugins', () => {
    // README:begin
    const codeshine = new Codeshine({
      plugins: [{
        name: 'my-plugin',
        version: '1.0.0',
        transformers: [{
          name: 'mark-todos',
          post: (html) => html.replace(/TODO/g, '<mark>TODO</mark>')
        }]
      }]
    });
    // README:end
    const html = codeshine.highlight('// TODO: tests', { language: 'javascript' });
    expect(html).toContain('// <mark>TODO</mark>: tests');
  });
});

/** README import specifier -> the source module the test aliases it to. */
const entries: Record<string, Record<string, unknown>> = {
  '@oxog/codeshine': main,
  '@oxog/codeshine/react': react,
  '@oxog/codeshine/languages': languages,
};

function readmeBlocks(): string[] {
  const readme = readFileSync(readmePath, 'utf8');
  return [...readme.matchAll(/```(?:ts|typescript|js|javascript|tsx|jsx)\n([\s\S]*?)```/g)].map(
    (m) => m[1] as string
  );
}

describe('README imports', () => {
  it('every name a README block imports is exported by that entry', () => {
    let checked = 0;
    for (const block of readmeBlocks()) {
      for (const m of block.matchAll(/^import \{([^}]*)\} from '([^']+)';$/gm)) {
        const entry = entries[m[2] as string];
        expect(entry, m[2]).toBeDefined();
        for (const name of (m[1] as string).split(',').map((n) => n.trim())) {
          expect(entry?.[name], `${name} from ${m[2]}`).toBeDefined();
          checked++;
        }
      }
    }
    expect(checked).toBe(15);
  });

  it('a block with imports imports every package export it uses', () => {
    const exported = new Set([...Object.keys(main), ...Object.keys(react)]);
    for (const block of readmeBlocks()) {
      if (!block.startsWith('import ')) continue;
      const imported = new Set(
        [...block.matchAll(/^import \{([^}]*)\} from '[^']+';$/gm)].flatMap((m) =>
          (m[1] as string).split(',').map((n) => n.trim())
        )
      );
      const used = [...block.matchAll(/(?<![.\w])(\w+)\(/g), ...block.matchAll(/<([A-Z]\w*)/g)].map(
        (m) => m[1] as string
      );
      for (const name of used) {
        if (exported.has(name) || /^use[A-Z]/.test(name)) {
          expect(imported.has(name), `${name} is used but not imported:\n${block}`).toBe(true);
        }
      }
    }
  });
});

describe('README drift guard', () => {
  it('every README example is reproduced verbatim in this file', () => {
    const source = readFileSync(thisFile, 'utf8');
    const normalize = (code: string) => code.replace(/\s+/g, ' ').trim();
    const reproduced = [...source.matchAll(/\/\/ README:begin\n([\s\S]*?)\/\/ README:end/g)].map(
      (m) => normalize(m[1] as string)
    );
    const blocks = readmeBlocks();
    for (const block of blocks) {
      const code = normalize(
        block
          .split('\n')
          .filter((line) => !line.startsWith('import '))
          .join('\n')
      );
      expect(reproduced, code.slice(0, 60)).toContain(code);
    }
    expect(blocks).toHaveLength(11);
    expect(reproduced).toHaveLength(11);
  });
});
