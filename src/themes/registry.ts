/**
 * Theme registry for Codeshine
 */

import type { Theme } from './types.js';
import type { ThemeRegistry } from './types.js';
import { darkThemes } from './dark/index.js';
import { lightThemes } from './light/index.js';
import { specialThemes } from './special/index.js';

/**
 * Create a new theme registry
 */
export function createThemeRegistry(): ThemeRegistry {
  const themes = new Map<string, Theme>();

  return {
    register(theme: Theme): void {
      themes.set(theme.name, theme);
    },

    get(name: string): Theme | undefined {
      return themes.get(name);
    },

    has(name: string): boolean {
      return themes.has(name);
    },

    getAll(): Theme[] {
      return [...themes.values()];
    },

    getNames(): string[] {
      return [...themes.keys()];
    },
  };
}

const defaultThemeRegistry = createThemeRegistry();
let defaultThemesRegistered = false;

/**
 * Register the built-in themes in the global registry, once.
 *
 * Runs before the first read or write of the global registry, so lookups made
 * before any `highlight()` call (`getTheme('dracula')`, `<ThemeProvider
 * theme="dracula">`) see the built-in themes, and a theme registered under a
 * built-in name replaces it instead of being overwritten by it later. Internal.
 */
export function ensureDefaultThemes(): void {
  if (defaultThemesRegistered) return;
  defaultThemesRegistered = true;
  for (const theme of [...darkThemes, ...lightThemes, ...specialThemes]) {
    defaultThemeRegistry.register(theme);
  }
}

/**
 * Global theme registry instance (built-in themes are registered on first use)
 */
export const globalThemeRegistry: ThemeRegistry = {
  register(theme) {
    ensureDefaultThemes();
    defaultThemeRegistry.register(theme);
  },
  get(name) {
    ensureDefaultThemes();
    return defaultThemeRegistry.get(name);
  },
  has(name) {
    ensureDefaultThemes();
    return defaultThemeRegistry.has(name);
  },
  getAll() {
    ensureDefaultThemes();
    return defaultThemeRegistry.getAll();
  },
  getNames() {
    ensureDefaultThemes();
    return defaultThemeRegistry.getNames();
  },
};

/**
 * Register a theme in the global registry
 */
export function registerTheme(theme: Theme): void {
  globalThemeRegistry.register(theme);
}

/**
 * Get a theme from the global registry
 */
export function getTheme(name: string): Theme | undefined {
  return globalThemeRegistry.get(name);
}

/**
 * Check if a theme exists in the global registry
 */
export function hasTheme(name: string): boolean {
  return globalThemeRegistry.has(name);
}

/**
 * Get all registered theme names
 */
export function getThemeNames(): string[] {
  return globalThemeRegistry.getNames();
}
