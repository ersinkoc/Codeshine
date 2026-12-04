<p align="center">
  <img src="https://codeshine.oxog.dev/logo.svg" alt="Codeshine Logo" width="120" height="120">
</p>

<h1 align="center">Codeshine</h1>

<p align="center">
  <strong>The ultimate syntax highlighter - beautiful code, zero compromises</strong>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@oxog/codeshine"><img src="https://img.shields.io/npm/v/@oxog/codeshine.svg?style=flat-square&color=blue" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/@oxog/codeshine"><img src="https://img.shields.io/npm/dm/@oxog/codeshine.svg?style=flat-square&color=green" alt="npm downloads"></a>
  <a href="https://github.com/ersinkoc/codeshine/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square" alt="license"></a>
  <a href="https://bundlephobia.com/package/@oxog/codeshine"><img src="https://img.shields.io/bundlephobia/minzip/@oxog/codeshine?style=flat-square&color=orange" alt="bundle size"></a>
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen?style=flat-square" alt="zero dependencies">
  <a href="https://github.com/ersinkoc/codeshine/actions"><img src="https://img.shields.io/github/actions/workflow/status/ersinkoc/codeshine/ci.yml?style=flat-square" alt="build status"></a>
</p>

<p align="center">
  <a href="https://codeshine.oxog.dev">Documentation</a> |
  <a href="https://codeshine.oxog.dev/playground">Playground</a> |
  <a href="https://github.com/ersinkoc/codeshine/blob/main/CHANGELOG.md">Changelog</a>
</p>

---

## Why Codeshine?

| Feature | Codeshine | Prism | Highlight.js | Shiki |
|---------|:---------:|:-----:|:------------:|:-----:|
| Zero Dependencies | ✅ | ❌ | ✅ | ❌ |
| TypeScript Native | ✅ | ❌ | ❌ | ✅ |
| 150+ Languages | ✅ | ✅ | ✅ | ✅ |
| React/Vue/Svelte | ✅ | ❌ | ❌ | ✅ |
| Line Highlighting | ✅ | Plugin | ❌ | ✅ |
| Streaming | ✅ | ❌ | ❌ | ❌ |
| Diff View | ✅ | ❌ | ❌ | ✅ |
| Auto Detection | ✅ | ✅ | ✅ | ❌ |

## Features

- **Zero Dependencies** - No external dependencies, pure TypeScript
- **150+ Languages** - JavaScript, TypeScript, Python, Rust, Go, Haskell, and many more
- **15 Themes** - VS Code, Dracula, Nord, One Dark, GitHub, Tokyo Night, and more
- **Framework Support** - React components and hooks included (`@oxog/codeshine/react`)
- **Rich Features** - Line numbers, line highlighting, diff view, word highlighting
- **Streaming** - Progressive rendering for large files
- **CDN Ready** - Use directly in browser via unpkg/jsdelivr
- **Plugin System** - Extensible with custom transformers
- **Auto Detection** - Automatic language detection
- **TypeScript First** - Full type safety with strict mode

## Installation

```bash
# npm
npm install @oxog/codeshine

# pnpm
pnpm add @oxog/codeshine

# yarn
yarn add @oxog/codeshine

# bun
bun add @oxog/codeshine
```

### CDN Usage

```html
<!-- ESM (recommended) -->
<script type="module">
  import { highlight } from 'https://unpkg.com/@oxog/codeshine/dist/browser/codeshine.esm.min.js';

  document.getElementById('code').innerHTML = highlight('const x = 1;', {
    language: 'javascript'
  });
</script>

<!-- IIFE (for older browsers) -->
<script src="https://unpkg.com/@oxog/codeshine/dist/browser/codeshine.iife.min.js"></script>
<script>
  const { highlight } = Codeshine;
  document.getElementById('code').innerHTML = highlight('const x = 1;', {
    language: 'javascript'
  });
</script>
```

## Quick Start

```javascript
import { highlight } from '@oxog/codeshine';

const html = highlight(`
function greet(name) {
  return \`Hello, \${name}!\`;
}
`, { language: 'javascript' });

document.getElementById('code').innerHTML = html;
```

## With Options

```javascript
import { highlight, themes } from '@oxog/codeshine';

const html = highlight(code, {
  language: 'typescript',
  theme: themes.dracula,
  lineNumbers: true,
  highlightLines: [2, 3], // range strings ('1-5') expand to at most MAX_RANGE_LINES
  copyButton: true,
  showLanguageBadge: true,
  filename: 'example.ts'
});
```

## React Integration

```tsx
import { CodeBlock, useHighlight } from '@oxog/codeshine/react';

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
```

## Vue and Svelte

Vue and Svelte components are not shipped yet. Use `highlight()` and bind the
returned HTML (`v-html` / `{@html}`); the output is escaped by Codeshine.

## Themes

### Dark Themes
`github-dark` | `vscode-dark` | `monokai` | `dracula` | `one-dark` | `nord` | `tokyo-night` | `catppuccin-mocha`

### Light Themes
`github-light` | `vscode-light` | `one-light` | `catppuccin-latte` | `solarized-light`

### High Contrast
`high-contrast-dark` | `high-contrast-light`

```javascript
import { themes, Codeshine, highlight } from '@oxog/codeshine';

// Use built-in theme
const codeshine = new Codeshine({
  theme: themes.tokyoNight
});

// Or by name
const html = highlight(code, {
  language: 'js',
  theme: 'tokyo-night'
});
```

The built-in themes are registered before the first lookup, so `getTheme('dracula')`,
`getThemeNames()` and `<ThemeProvider theme="dracula">` work before any `highlight()` call.

`defineTheme` and `extendTheme` take any subset of `colors` (including a subset of
`colors.tokens`); the missing entries come from the defaults or the base theme.

`themes.nightOwl` and `themes.synthwave` are deprecated: Codeshine ships no Night Owl or
Synthwave theme, and these keys are `tokyoNight` (`tokyo-night`) and `dracula`. Use those
names directly.

## Supported Languages

<details>
<summary><strong>150+ Languages Supported</strong></summary>

The Tier 1 languages are registered automatically. Register any other
language once before using it:

```javascript
import { highlight, registerLanguage } from '@oxog/codeshine';
import { python, rust } from '@oxog/codeshine/languages';

registerLanguage(python);
registerLanguage(rust);
highlight('def f(): pass', { language: 'python' });
```

A single language can also be imported on its own, e.g.
`import { python } from '@oxog/codeshine/languages/tier2/python'`.
Unknown or unregistered language names render as escaped plain text.

**Tier 1 (Core):** JavaScript, TypeScript, JSX, TSX, HTML, CSS, JSON, Markdown

**Tier 2 (Popular):** Python, Java, C, C++, C#, Go, Rust, Ruby, PHP, Swift, Kotlin

**Tier 3 (Web/Config):** Bash, GraphQL, PowerShell, SQL, TOML, XML, YAML

**Tier 4 (Data):** CSV, Diff, JSON5, Regex

**Tier 5 (Extended):** Lua, Dockerfile, Perl, R, Scala, Haskell, Elixir, Clojure, F#, Dart, Zig, Nim, Solidity, GLSL, HLSL, and more

**Tier 6 & 7:** Verilog, SystemVerilog, VHDL, NASM, COBOL, Fortran, Ada, Erlang, OCaml, and many more specialized languages

</details>

## Advanced Features

### Diff View

```javascript
const code = `function add(a, b) {
  return a - b;
  return a + b;
}`;

const html = highlight(code, {
  language: 'javascript',
  diffLines: { removed: [2], added: [3] }
});
```

### Line Highlighting & Focus

```javascript
const html = highlight(code, {
  language: 'python',
  highlightLines: [1, 3, '5-7'],
  focusLines: [3, 4, 5], // Dim everything except these
});
```

Range strings expand to at most `MAX_RANGE_LINES` (1,000,000) line numbers; entries past the limit are ignored, so a range taken from untrusted input cannot force an unbounded allocation.

### Streaming (Large Files)

```javascript
import { highlightStream } from '@oxog/codeshine';

for await (const chunk of highlightStream(largeCode, {
  language: 'javascript',
  chunkSize: 50
})) {
  container.innerHTML += chunk;
}
```

With `autoDetect`, the language is detected once from the whole document before the first chunk and reused for every chunk, so a mixed-language document is never rendered with different languages in different chunks.

A chunk never ends inside a block comment or a multi-line string: the last chunk is extended past `chunkSize` until that construct closes, so streamed output tokenizes exactly like a single `highlight()` call. A construct left open at the end of the file keeps the final chunk running to the last line.

### Long Lines

On a line longer than 2,000 characters each rule looks at most 2,000 characters ahead, so a
long line of hostile input (minified code, an unclosed `[` repeated 50,000 times) cannot make
highlighting quadratic. Lines up to that length tokenize exactly; on a longer line a single
token longer than about 1,750 characters, such as a data-URI image in a Markdown link, is
split. `matchWindow` moves that bound:

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `matchWindow` | `number` | `2000` | Characters a rule may look ahead on a long line. A positive integer, or `Infinity` for no bound. Any other value throws a `RangeError`. |

```javascript
highlight(markdownWithDataUris, { language: 'markdown', matchWindow: 20000 });

// Instance default, overridable per call; also honoured by every streaming API
const codeshine = new Codeshine({ matchWindow: 20000 });
```

`Infinity` restores the unbounded look-ahead of 1.2.x: a single long line of hostile input can
then take seconds or minutes, so use it only for input you trust. A larger window costs time
the same way, in proportion to its size.

### Auto Detection

```javascript
import { detectLanguage } from '@oxog/codeshine';

const result = detectLanguage(unknownCode);
console.log(result); // { language: 'python', confidence: 0.95 }
```

### Custom Plugins

```javascript
import { Codeshine } from '@oxog/codeshine';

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
```

Errors thrown by your callbacks (transformers, plugin hooks, `onChunk`) propagate from the call
that ran them; an `onChunk` that returns a rejected promise rejects the stream. A rejected
promise from a plugin's `onInit` or from `<CodeBlock>`'s `onCopy` / `onLineClick`, which nothing
waits for, is logged with `console.error` (prefixed `[codeshine]`).

## Bundle Size

The CDN files in `dist/browser/` contain every language definition:

| Bundle | Size | Gzip |
|--------|------|------|
| ESM | 610 KB | 135 KB |
| ESM (min) | 381 KB | 109 KB |
| IIFE | 674 KB | 139 KB |
| IIFE (min) | 381 KB | 110 KB |

From npm the package is marked `"sideEffects": false`, so a bundler keeps only what you import.
Measured with esbuild (`--bundle --minify`):

| Import | Min + gzip |
|--------|-----------:|
| `import { highlight }` (Tier 1 languages and all themes) | 14.3 KB |
| `highlight` + `registerLanguage(python)` | 15.1 KB |
| `import { detectLanguage }` | 1.6 KB |
| `highlight` + every language from `allLanguages` | 104.8 KB |

## Browser Support

- Chrome 80+
- Firefox 80+
- Safari 14+
- Edge 80+

## Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

## License

MIT License - see [LICENSE](LICENSE) for details.

---

<p align="center">
  Made with love by <a href="https://github.com/ersinkoc">Ersin KOC</a>
</p>
