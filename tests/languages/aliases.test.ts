/**
 * Language names and aliases of the bundled definitions (1.1.1).
 *
 * Up to 1.1.0 `v`, `re` and `sv` were claimed by two languages each and
 * verilog claimed `vhdl` and `systemverilog`, so the language a name resolved
 * to depended on the order in which the tiers were registered.
 */

import { describe, it, expect } from 'vitest';
import { allLanguages, createLanguageRegistry } from '../../src/languages/index.js';

describe('bundled language aliases', () => {
  const names = new Set(allLanguages.map((l) => l.name));

  it('have unique language names', () => {
    expect(names.size).toBe(allLanguages.length);
  });

  it('never claim an alias twice', () => {
    const owners = new Map<string, string[]>();
    for (const lang of allLanguages) {
      for (const alias of lang.aliases ?? []) {
        owners.set(alias, [...(owners.get(alias) ?? []), lang.name]);
      }
    }
    const shared = [...owners].filter(([, langs]) => langs.length > 1);
    expect(shared).toEqual([]);
  });

  it('never use another language name as an alias, except as a fallback the name always beats', () => {
    // These aliases point at a close relative (zsh -> bash) and only apply
    // while the language of that name is not registered.
    const fallbacks = allLanguages.flatMap((l) =>
      (l.aliases ?? []).filter((a) => names.has(a) && a !== l.name).map((a) => `${a}->${l.name}`)
    );
    expect(fallbacks.sort()).toEqual(
      [
        'docker->dockerfile',
        'hcl->terraform',
        'ksh->bash',
        'nasm->assembly',
        'sass->scss',
        'zsh->bash',
      ].sort()
    );
  });

  it('resolve every name and alias the same way in any registration order', () => {
    const forward = createLanguageRegistry();
    const backward = createLanguageRegistry();
    allLanguages.forEach((l) => forward.register(l));
    [...allLanguages].reverse().forEach((l) => backward.register(l));

    for (const lang of allLanguages) {
      expect(forward.resolve(lang.name)?.name).toBe(lang.name);
      expect(backward.resolve(lang.name)?.name).toBe(lang.name);
      expect(forward.resolve(lang.name.toUpperCase())?.name).toBe(lang.name);
      expect(backward.resolve(lang.name.toUpperCase())?.name).toBe(lang.name);
      for (const alias of lang.aliases ?? []) {
        const expected = names.has(alias) ? alias : lang.name;
        expect(forward.resolve(alias)?.name).toBe(expected);
        expect(backward.resolve(alias)?.name).toBe(expected);
      }
    }
  });

  it('resolve the formerly ambiguous names to one language', () => {
    const registry = createLanguageRegistry();
    allLanguages.forEach((l) => registry.register(l));
    expect(registry.resolve('v')?.name).toBe('vlang');
    expect(registry.resolve('sv')?.name).toBe('systemverilog');
    expect(registry.resolve('re')?.name).toBe('reasonml');
    expect(registry.resolve('vhdl')?.name).toBe('vhdl');
    expect(registry.resolve('systemverilog')?.name).toBe('systemverilog');
    expect(registry.resolve('regexp')?.name).toBe('regex');
  });

  it('fall back from a related name only while that language is not registered', () => {
    const bash = allLanguages.find((l) => l.name === 'bash')!;
    const zsh = allLanguages.find((l) => l.name === 'zsh')!;
    const registry = createLanguageRegistry();
    registry.register(bash);
    expect(registry.resolve('zsh')?.name).toBe('bash');
    registry.register(zsh);
    expect(registry.resolve('zsh')?.name).toBe('zsh');
  });
});
