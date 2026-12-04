# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed
- An async `onChunk` (streaming APIs: `highlightStream`, `highlightWithProgress`, `createStreamingHighlighter`, `Codeshine#highlightStream`) that rejected caused an unhandled promise rejection while the stream carried on as if nothing failed. A promise returned by `onChunk` is now awaited before the next chunk, and its rejection rejects the stream, like a synchronous throw already did.
- A rejected promise returned by a plugin's `onInit` or by `<CodeBlock>`'s `onCopy` / `onLineClick` (React) was an unhandled promise rejection. It is now logged with `console.error` (prefixed `[codeshine]`); synchronous throws still propagate as before.

## [1.4.3] - 2026-12-04

### Fixed
- `mergeWithDefaults(defaults, overrides)` let an override that is `undefined` (an option forwarded unset, e.g. `{ theme: props.theme }`) erase the default, so the result had `theme: undefined`. An `undefined` override now keeps the default, as `deepMerge` already did; `false`, `0`, `''` and `null` still override.

## [1.4.2] - 2026-12-03

### Fixed
- `<CodeBlock onLineClick>` (React) never called `onLineClick`: the click handler looks for a `data-line` attribute that the rendered lines did not carry. With `onLineClick` set, every line now has `data-line` (its line number); without it the markup is unchanged.
- Streaming (`highlightStream`, `highlightWithProgress`, `createStreamingHighlighter`, `Codeshine#highlightStream`) dropped a blank line that ended a chunk when a language was set, so the streamed document was a line short of `highlight()`. A chunk is now extended until it ends on a non-empty line.
- CRLF (`\r\n`) input left the `\r` in the rendered line text (inside the last token of every line, e.g. a `//` comment), where the HTML parser reads it as an extra line feed, so CRLF and LF input rendered differently. A CRLF break now renders exactly like LF in `highlight()`, `Codeshine#highlight` and the streaming APIs; `tokenize()` puts the `\r` in the newline token (`'\r\n'`), so the tokens still join back to the input. A lone `\r` is left as it is.
- Without a language, `highlight()` rendered an empty extra line for a trailing newline (`'a\nb\n'` gave 3 lines, 2 with a language). Plain text now follows the same rule as highlighted code: an empty last line is not rendered (an empty input renders no lines). Streaming without a language keeps blank lines at chunk ends, as it already did with one.

## [1.4.1] - 2026-12-02

### Documentation
- README examples are run by the test suite (`tests/readme/readme-examples.test.tsx`), which fails when a README example changes without the test. Fixed the examples that did not work as written: the Themes example now imports `highlight`; the Diff View code no longer starts with an empty line (which shifted `removed: [2]` onto the `function` line) or carries literal `-`/`+` prefixes (the diff gutter adds the markers); the Custom Plugins transformer uses the `post(html)` hook, since `phase: 'post'` / `transform` are not `Transformer` fields and were silently ignored.

## [1.4.0] - 2026-12-02

### Added
- `matchWindow` option (`highlight()`, `Codeshine` instances and their `highlight`/`highlightStream`, `highlightStream`, `highlightWithProgress`, `createStreamingHighlighter`, and `tokenize`/`tokenizeLine` through a new `TokenizeOptions` argument): how many characters a rule may look ahead on a line longer than that. The default stays 2,000, so output is unchanged. Raise it to keep a single token longer than about 1,750 characters (a data-URI image in a Markdown link) in one piece on a long line; `Infinity` restores the unbounded look-ahead of 1.2.x, which a long line of hostile input can make take seconds. A value that is not a positive integer or `Infinity` throws a `RangeError`. `DEFAULT_MATCH_WINDOW` is exported.

## [1.3.0] - 2026-12-02

### Added
- `lineStart` option for a pattern rule of a custom language: the rule applies only at the start of a line (after indentation). A rule is matched against the rest of the line, so its `^` means "at the current position"; the bundled definitions now set `lineStart` for their rules that start with `^`.

### Fixed
- Markdown: a ```` ``` ```` or `$$` in the middle of a line (``Wrap code in ``` fences.``) no longer opens a code block or math block that highlights the rest of the document as a string. Fences and `$$` blocks open, and on later lines close, only at the start of a line (after indentation), so a ```` ``` ```` inside fenced code no longer ends the block either. One-line `$$x$$` inside text is still highlighted. Language definitions can opt into this with the new `lineStart` option of a string definition.
- JavaScript/TypeScript: `${…}` interpolations are highlighted on every line of a multi-line template literal, not only when the literal opens and closes on the same line; a backtick inside such an interpolation (`` ${"`"} ``) no longer ends the literal.
- HTML, Markdown, JSX and TSX: a very long tag name without a closing `>` (`<aaaa…`, 100 KB) highlights in milliseconds instead of about 7 seconds; the tag rules backtracked quadratically. Matches are unchanged.
- Markdown, diff, TOML, YAML, bash and the other bundled languages with `^` rules: those rules match only at the start of a line. A `#` in a sentence (`Use C# or F#`) no longer starts a heading, `a > b` no longer starts a blockquote, `x - y` no longer starts a list item, and a `+` inside a diff line is no longer an added line.
- Very long lines with an opener that never closes no longer take seconds: a rule used to scan to the end of the line again at every opener, so a 100 KB line of `[^` took 13 s in Markdown and 24 s in the `regex` language, `(/[` took 6 s in JavaScript/TypeScript, `<![CDATA[` 5 s in Markdown, a long tag name 6.6 s in XML. On a line longer than 2,000 characters a rule now looks at most 2,000 characters ahead, so every 100 KB adversarial line of the test suite highlights within the 3 s budget in all 150 languages. Lines up to 2,000 characters tokenize exactly as before; on a longer line, a single rule match longer than about 1,750 characters (a 3 KB bold span, say) is not found as one token.

## [1.2.1] - 2026-12-02

### Fixed
- `highlightWords` with an empty string (`highlightWords: ['']`, e.g. an empty search box) no longer hangs: the word matched at the same position forever and grew the output until it failed with `RangeError: Invalid string length`. Empty words are ignored.
- `highlightWords` entries that start with `&`, `<`, `>`, `"` or `'` (`'&&'`, `'<'`, `"'q'"`) are highlighted; they never matched before.
- Streaming (`highlightStream`, `highlightWithProgress`, `createStreamingHighlighter`, `Codeshine#highlightStream`): `highlightLines`, `focusLines`, `diffLines` and `highlightRanges` refer to lines of the whole document, as in a single `highlight()` call. They were applied to each chunk's own line numbers, so `highlightLines: [2]` with `chunkSize: 5` also marked lines 7 and 12.

## [1.2.0] - 2026-12-02

### Changed

- Built with tsup instead of `tsc`: ESM `.js` and CommonJS `.cjs` files with `.d.ts`/`.d.cts` declarations directly under `dist/` (was `dist/esm`, `dist/cjs` and `dist/types`), with shared chunks so every entry point uses the same registries and classes. `main`, `module`, `types` and every `exports` target point to the new files; the exported names and types of every entry point are unchanged, and `dist/browser/*` (CDN bundles, `unpkg`/`jsdelivr`) is unchanged. Deep imports of `dist/esm/…`, `dist/cjs/…` or `dist/types/…` files (outside `exports`) no longer resolve.
- The `./languages/*` subpath pattern serves the same modules as before (`@oxog/codeshine/languages/tier2/python`, `…/languages/registry`, `…/languages/types`, …), now from `dist/languages/*.js` / `*.cjs` with `*.d.ts` / `*.d.cts`.
- `engines.node` is `>=18` (was `>=18.0.0`, the same range).
- Tooling: adopted oxog-standard (ESLint 10 with typescript-eslint type-checked rules and the React hooks rules, now also covering the React renderer and `themes/css-vars.ts`; TypeScript 5.9; publint and Are The Types Wrong in `test:package`; managed CI and tag-triggered publish workflows). Lint fixes in the sources do not change behaviour: the React `CodeBlock` marks the clipboard copy it does not await with `void` (`useCopy()` handles failures), and the HTML renderer no longer initialises variables that are always assigned before use.

### Added

- `typesVersions` for TypeScript projects using `moduleResolution: "node"` (node10), which ignores `exports`: every subpath, including the `languages/*` pattern, now resolves to its type declarations there.
- `@types/react` is declared as an optional peer dependency (the `./react` declarations import `react`).

## [1.1.1] - 2026-12-01

### Fixed
- Custom languages: pattern rules declared with the `/g` (or `/y`) flag now match. `defineLang` with `/\b(if|else)\b/g` used to tokenize every word as a variable; the flags are now ignored when a rule is matched. The `/g` rules inside the bundled definitions keep their 1.1.0 behaviour, so the output of the built-in languages is unchanged.
- `hasLanguage`, `getLanguage`, `getLanguageNames`, `getTheme`, `hasTheme` and `getThemeNames` see the Tier 1 languages and the built-in themes before the first `highlight()` call; on a fresh import `getTheme('dracula')` was `undefined` and `<ThemeProvider theme="dracula">` rendered github-dark. A language or theme registered under a built-in name before the first `highlight()` call is no longer overwritten by the built-in one.
- Ambiguous language aliases: `v` is V (`vlang`), not Verilog; `sv` is SystemVerilog; `re` is ReasonML (no longer also claimed by `regex`, which keeps `regexp`); Verilog no longer claims `vhdl` and `systemverilog`, which are languages of their own. No alias belongs to two bundled languages, and a language's own name wins over another language's alias in any registration order (`zsh` resolves to bash only until the zsh definition is registered).
- `defineTheme` and `extendTheme` accept partial `colors` (and partial `colors.tokens`) in their types, matching the deep merge they already did at runtime.
- `detectLanguage` no longer labels Python with list comprehensions (`[x for x in arr if ...]`) as bash.
- Tree-shaking: the package is marked `"sideEffects": false` and the combined `allLanguages`/`allThemes` arrays are built with a pure call, so a bundler drops what is not imported. `import { highlight }` measures 14.3 KB min+gzip with esbuild (104.8 KB before; still about 105 KB when you register every language).

### Deprecated
- `themes.nightOwl` and `themes.synthwave`: Codeshine ships no Night Owl or Synthwave theme; these keys are `tokyoNight` and `dracula`. They keep working; use `themes.tokyoNight` / `themes.dracula`.

### Changed
- README: 15 themes (not 14), theme names `vscode-dark`/`vscode-light` (not `vs-dark`/`vs-light`), Prolog removed from the language list (it is not shipped), measured bundle sizes.

## [1.1.0] - 2026-11-30

### Security
- The language badge (`showLanguageBadge`) now escapes the language name. An unknown name, such as a markdown fence info string, was written into the HTML unescaped, so `language: '<img src=x onerror=…>'` injected markup.
- Values written into `style` attributes (theme colors and fonts, `maxHeight`) are escaped, so a `"` can no longer close the attribute and add new ones. Output for the built-in themes is unchanged.
- `deepMerge` (used by `defineTheme`/`extendTheme`) ignores `__proto__`, `constructor` and `prototype` keys; a parsed-JSON `__proto__` key replaced the merged object's prototype.
- Line attributes and classes, range-highlight classes and styles are escaped, and `style`/`on*` line attributes are rejected.
- Range strings expand to at most `MAX_RANGE_LINES` (1,000,000) lines; `'1-5000000'` used to allocate millions of entries and could crash with a `RangeError`.

### Fixed
- **CommonJS**: `require('@oxog/codeshine')` (and every subpath) failed with `exports is not defined in ES module scope`, because `dist/cjs` was loaded as ESM. The CommonJS build now ships its own `package.json` with `"type": "commonjs"`.
- **One module instance per environment**: bundlers that apply the `browser` condition (Vite, webpack, esbuild) loaded the main entry from the pre-bundled browser file and the subpaths from `dist/esm`, so `registerLanguage` from `@oxog/codeshine/languages` (or the React components) used a different registry than `highlight()` from `@oxog/codeshine`. The `browser` condition and field were removed; the CDN files are still published under `dist/browser/` (`unpkg`/`jsdelivr`).
- Long lines no longer take quadratic time: every rule used to scan the rest of the line at each position. A 100 KB minified line took tens of seconds; it now takes well under a second.
- `detectLanguage` (and `autoDetect`) no longer backtracks catastrophically on markdown-link-like input (`[a](` repeated 25,000 times took minutes) or on unclosed `{`.
- JavaScript/TypeScript: `a / b / c` is division, not a regex literal; a regex literal is recognised only in expression position (after an operator, opening punctuation or keywords such as `return`), and `/` inside a character class (`/[/]+/`) no longer ends it.
- `Codeshine` instances resolve embedded languages (`<script lang="ts">` in vue, `<style>` in html) from their own registry before the global one.
- An empty or inverted `highlightRanges` entry (`end <= start`) is ignored instead of duplicating the text it overlapped.
- The badge for a language named like an `Object.prototype` member (`constructor`, `toString`) no longer prints a function's source.
- React entry types use `ReactElement` instead of the global `JSX` namespace, which `@types/react` 19 removed.
- Tokenizer: lookbehind-first rules match against the full line; contextual keywords (`get`, `set`, `of`, `from`, `async`) stay callable; markdown fenced code blocks are multi-line strings; `<script>`/`<style>` bodies (including attributed vue/svelte tags and HTML script-data escape states) are tokenized with their embedded language.
- `transformers`, `autoDetect` and `tabSize` options are honoured; token transformers, stream termination and entity handling in word highlighting were fixed.
- Streaming detects the language once per document and never ends a chunk inside a multi-line construct.
- Language detection counts every occurrence of a signature.

### Added
- `tokenize()` and `tokenizeLine()` accept an optional language resolver for embedded regions (exported type `LanguageResolver`).
- `"./package.json"` export, and `types` split per condition (`dist/types` for `import`, `dist/cjs` for `require`).

### Changed
- README: corrected examples (`highlightStream`, `useHighlight`, `diffLines`), documented language registration and per-language imports, and stopped advertising unpublished Vue/Svelte entry points.
- Tooling: `typecheck`, `check`, `test:package` scripts; `prepublishOnly` runs lint, typecheck, coverage, build and a packed-archive check; CI runs on Node 18–24.

## [1.0.4] - 2026-01-08

### Added
- **Haskell language support** with comprehensive test coverage (96 tests, 100% coverage)
- New `website:sync` script for local development workflow
- TypeScript path mappings for website to use local codeshine build

### Fixed
- **Haskell tokenization** - removed `/g` flags from patterns that broke regex matching
- Added `operators` property to Haskell definition for proper operator highlighting
- GitHub Actions workflow now properly syncs dist to website before build

### Changed
- **Website architecture** - now uses local `dist/` build instead of npm package
- Improved CI/CD pipeline with proper build order (build → sync → website build)
- Website development workflow simplified with `npm run website:dev`

## [1.0.3] - 2026-01-08

### Changed
- **Refactored range highlighting** - replaced regex-based HTML manipulation with token-level range splitting for improved reliability
- Word highlighting now uses manual HTML parser instead of regex for safer text node matching
- Added event loop yields in streaming functions for better responsiveness

### Added
- `RenderableToken` interface to support rangeHighlight metadata on tokens
- CLAUDE.md for AI assistant guidance

## [1.0.2] - 2026-01-08

### Security
- **Fixed ReDoS vulnerability** in word highlighting - user-provided words are now properly escaped for regex to prevent catastrophic backtracking attacks

### Fixed
- Word highlighting now correctly matches literal strings (e.g., `console.log` no longer matches `consolexlog`)
- React CodeBlock copy button now properly triggers copy functionality
- Removed unused imports in React hooks (`useEffect`, `useCallback`, `React`, `ReactNode`)
- Fixed `useMemo` dependency array in `useHighlight` hook

### Changed
- Added explicit `| undefined` to optional TypeScript properties for `exactOptionalPropertyTypes` compatibility
- Improved copy button UX - now shows "Copied!" feedback after clicking

## [1.0.1] - 2026-01-01

### Added
- Browser/CDN builds (ESM + IIFE) via unpkg and jsdelivr
- Interactive playground page on documentation site
- Performance benchmark script (`npm run benchmark`)
- CI/CD workflows for testing and automated releases

### Changed
- Improved README with comparison table and badges
- Added CDN usage examples to documentation

### Fixed
- Line spacing issue in rendered code blocks

## [1.0.0] - 2026-01-01

### Added

#### Core Features
- Zero-dependency syntax highlighting engine
- Support for 45+ programming languages
- 14 built-in themes (9 dark, 5 light)
- Line numbers with customizable starting line
- Line highlighting and focus mode
- Diff view support (added/removed/modified lines)
- Word highlighting within code blocks
- Streaming support for large files
- Auto language detection

#### Language Support
- **Tier 1 (Core):** JavaScript, TypeScript, JSX, TSX, HTML, CSS, JSON, Markdown
- **Tier 2 (Popular):** Python, Java, C, C++, C#, Go, Rust, Ruby, PHP, Swift, Kotlin
- **Tier 3 (Web/Config):** Bash, GraphQL, PowerShell, SQL, TOML, XML, YAML
- **Tier 4 (Data):** CSV, Diff, JSON5, Regex
- **Tier 5 (Extended):** Lua, Dockerfile, Perl, R, Scala, Haskell, Elixir, and more

#### Themes
- **Dark:** VS Code Dark, GitHub Dark, Dracula, One Dark, Nord, Tokyo Night, Catppuccin Mocha, Monokai
- **Light:** VS Code Light, GitHub Light, One Light, Solarized Light, Catppuccin Latte
- **Accessibility:** High Contrast Dark, High Contrast Light

#### Integrations
- React components with hooks (`useCodeshine`, `useTheme`)
- VitePress/markdown integration
- Plugin system with transformers
- CSS variable generation for custom styling

#### Developer Experience
- Full TypeScript support with strict typing
- Tree-shakeable ES modules
- CommonJS support for Node.js
- Comprehensive API documentation
- 99%+ test coverage

### Security
- No external dependencies (zero supply chain risk)
- XSS-safe HTML output with proper escaping
- Content Security Policy (CSP) compatible

---

## [Unreleased]

### Planned
- Vue 3 component (official)
- Svelte component (official)
- VS Code extension
- More themes

[1.1.1]: https://github.com/ersinkoc/Codeshine/releases/tag/v1.1.1
[1.1.0]: https://github.com/ersinkoc/Codeshine/releases/tag/v1.1.0
[1.0.4]: https://github.com/ersinkoc/codeshine/releases/tag/v1.0.4
[1.0.3]: https://github.com/ersinkoc/codeshine/releases/tag/v1.0.3
[1.0.2]: https://github.com/ersinkoc/codeshine/releases/tag/v1.0.2
[1.0.1]: https://github.com/ersinkoc/codeshine/releases/tag/v1.0.1
[1.0.0]: https://github.com/ersinkoc/codeshine/releases/tag/v1.0.0
[Unreleased]: https://github.com/ersinkoc/Codeshine/compare/v1.4.3...HEAD
[1.4.3]: https://github.com/ersinkoc/Codeshine/compare/v1.4.2...v1.4.3
[1.4.2]: https://github.com/ersinkoc/Codeshine/compare/v1.4.1...v1.4.2
[1.4.1]: https://github.com/ersinkoc/Codeshine/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/ersinkoc/Codeshine/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/ersinkoc/Codeshine/compare/v1.2.1...v1.3.0
[1.2.1]: https://github.com/ersinkoc/Codeshine/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/ersinkoc/Codeshine/compare/v1.1.1...v1.2.0
