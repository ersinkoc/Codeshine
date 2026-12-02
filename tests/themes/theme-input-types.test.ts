/**
 * defineTheme/extendTheme accept partial colors at the type level (1.1.1).
 *
 * The runtime deep-merges `colors` (and `colors.tokens`) over the defaults,
 * but up to 1.1.0 the parameter types required complete `ThemeColors` and
 * `TokenColors` objects, so the documented partial form did not type-check.
 */

import { describe, it, expect } from 'vitest';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';
import { defineTheme, extendTheme } from '../../src/themes/define-theme.js';
import { githubDark } from '../../src/themes/dark/github-dark.js';

const root = fileURLToPath(new URL('../../', import.meta.url));

function typeErrors(source: string): string[] {
  const fileName = `${root}tests/themes/__theme-input-fixture.ts`;
  const options: ts.CompilerOptions = {
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    exactOptionalPropertyTypes: true,
    types: [],
  };
  const host = ts.createCompilerHost(options);
  const readFile = host.readFile.bind(host);
  host.readFile = (f) => (f === fileName ? source : readFile(f));
  const fileExists = host.fileExists.bind(host);
  host.fileExists = (f) => f === fileName || fileExists(f);
  const getSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (f, lang, ...rest) =>
    f === fileName ? ts.createSourceFile(f, source, lang) : getSourceFile(f, lang, ...rest);
  const program = ts.createProgram([fileName], options, host);
  return ts
    .getPreEmitDiagnostics(program)
    .filter((d) => d.file?.fileName === fileName)
    .map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n'));
}

describe('theme input types', () => {
  it('accept partial colors and partial tokens', () => {
    const errors = typeErrors(`
import { defineTheme, extendTheme } from '../../src/themes/define-theme.js';
import { githubDark } from '../../src/themes/dark/github-dark.js';

export const a = defineTheme({ name: 'a', type: 'dark', colors: { background: '#000' } });
export const b = defineTheme({ name: 'b', type: 'light', colors: { tokens: { keyword: '#f00' } } });
export const c = extendTheme(githubDark, { name: 'c', colors: { foreground: '#fff', tokens: { string: '#0f0' } } });
`);
    expect(errors).toEqual([]);
  }, 30_000);

  it('still reject unknown or mistyped fields', () => {
    const errors = typeErrors(`
import { defineTheme } from '../../src/themes/define-theme.js';
export const a = defineTheme({ name: 'a', type: 'dark', colors: { tokens: { keyword: 1 } } });
`);
    expect(errors.length).toBeGreaterThan(0);
  }, 30_000);

  it('fill the missing entries at runtime', () => {
    const theme = extendTheme(githubDark, { name: 'c', colors: { tokens: { string: '#0f0' } } });
    expect(theme.colors.tokens.string).toBe('#0f0');
    expect(theme.colors.tokens.keyword).toBe(githubDark.colors.tokens.keyword);
    expect(theme.colors.background).toBe(githubDark.colors.background);
    expect(
      defineTheme({ name: 'd', type: 'dark', colors: { background: '#000' } }).colors.tokens.keyword
    ).toBeTruthy();
  });
});
