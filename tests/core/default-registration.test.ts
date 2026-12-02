/**
 * Default registrations before the first highlight() call (1.1.1).
 *
 * Up to 1.1.0 the Tier 1 languages and the built-in themes were registered by
 * the first `highlight()` call, so on a fresh import `hasLanguage('typescript')`
 * was false, `getTheme('dracula')` undefined, `getThemeNames()` empty and
 * `<ThemeProvider theme="dracula">` rendered github-dark.
 *
 * Every test imports a fresh copy of the modules so no earlier highlight()
 * call can have filled the registries.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createElement as h, useContext } from 'react';
import { renderToString } from 'react-dom/server';

beforeEach(() => {
  vi.resetModules();
});

// A fresh import transforms every language and theme module again; under
// coverage on a loaded machine that can exceed the default 5s.
describe('global registries on a fresh import', { timeout: 30_000 }, () => {
  it('know the Tier 1 languages before any highlight() call', async () => {
    const { hasLanguage, getLanguage, getLanguageNames } = await import('../../src/index.js');
    expect(hasLanguage('typescript')).toBe(true);
    expect(getLanguage('ts')?.name).toBe('typescript');
    expect(getLanguageNames()).toEqual(
      expect.arrayContaining([
        'javascript',
        'typescript',
        'jsx',
        'tsx',
        'html',
        'css',
        'json',
        'markdown',
      ])
    );
  });

  it('know the built-in themes before any highlight() call', async () => {
    const { getTheme, hasTheme, getThemeNames, allThemes } = await import('../../src/index.js');
    expect(getTheme('dracula')?.name).toBe('dracula');
    expect(hasTheme('nord')).toBe(true);
    expect(getThemeNames()).toEqual(allThemes.map((t) => t.name));
  });

  it('keep a theme registered under a built-in name before the first highlight()', async () => {
    const { registerTheme, extendTheme, githubDark, getTheme, highlight } =
      await import('../../src/index.js');
    const custom = extendTheme(githubDark, {
      name: 'github-dark',
      colors: { background: '#000001' },
    });
    registerTheme(custom);
    highlight('const a = 1', { language: 'javascript' });
    expect(getTheme('github-dark')).toBe(custom);
  });

  it('keep a language registered under a default name before the first highlight()', async () => {
    const { registerLanguage, defineLang, getLanguage, highlight } =
      await import('../../src/index.js');
    const custom = defineLang({ name: 'json', patterns: [{ pattern: /x/, type: 'keyword' }] });
    registerLanguage(custom);
    highlight('{}', { language: 'json' });
    expect(getLanguage('json')).toBe(custom);
  });

  it('let tokenize() resolve embedded Tier 1 languages before any highlight() call', async () => {
    const { tokenize } = await import('../../src/core/tokenizer.js');
    const { html } = await import('../../src/languages/tier1/html.js');
    const tokens = tokenize('<script>const a = 1;</script>', html);
    expect(tokens.some((t) => t.type === 'keyword' && t.value === 'const')).toBe(true);
  });

  it('let <ThemeProvider theme="dracula"> resolve the name before any highlight() call', async () => {
    const { ThemeProvider, ThemeContext } =
      await import('../../src/renderers/react/ThemeProvider.js');
    const Probe = () => {
      const ctx = useContext(ThemeContext);
      return h('i', null, `${ctx?.theme.name} / ${ctx?.themes.length}`);
    };
    const markup = renderToString(h(ThemeProvider, { theme: 'dracula' }, h(Probe)));
    expect(markup).toContain('<i>dracula / 15</i>');
  });
});
