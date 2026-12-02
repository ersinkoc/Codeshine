/**
 * All themes export
 */

// Types
export type {
  Theme,
  ThemeColors,
  TokenColors,
  ThemeFonts,
  ThemeSpacing,
  ThemeBorders,
  ThemeRegistry,
  CSSVariables,
  ThemeInjectionOptions,
} from './types.js';

// Helpers
export { defineTheme, extendTheme } from './define-theme.js';

// CSS Variables
export {
  generateCSSVars,
  generateCSSString,
  injectThemeStyles,
  removeThemeStyles,
} from './css-vars.js';

// Registry
export {
  createThemeRegistry,
  globalThemeRegistry,
  registerTheme,
  getTheme,
  hasTheme,
  getThemeNames,
} from './registry.js';

// Dark themes
export {
  githubDark,
  vscodeDark,
  monokai,
  dracula,
  oneDark,
  nord,
  tokyoNight,
  catppuccinMocha,
  darkThemes,
} from './dark/index.js';

// Light themes
export {
  githubLight,
  vscodeLight,
  oneLight,
  catppuccinLatte,
  solarizedLight,
  lightThemes,
} from './light/index.js';

// Special themes
export { highContrastDark, highContrastLight, specialThemes } from './special/index.js';

// Combined exports
import type { Theme } from './types.js';
import {
  darkThemes,
  githubDark,
  vscodeDark,
  monokai,
  dracula,
  oneDark,
  nord,
  tokyoNight,
  catppuccinMocha,
} from './dark/index.js';
import {
  lightThemes,
  githubLight,
  vscodeLight,
  oneLight,
  catppuccinLatte,
  solarizedLight,
} from './light/index.js';
import { specialThemes, highContrastDark, highContrastLight } from './special/index.js';

/**
 * All themes combined
 *
 * Built with a call annotated as pure so that a bundler can drop it when
 * `allThemes` is not imported.
 */
export const allThemes: Theme[] = /* @__PURE__ */ ([] as Theme[]).concat(
  darkThemes,
  lightThemes,
  specialThemes
);

/**
 * Themes object for easy access
 */
export const themes = {
  // Dark
  vsDark: vscodeDark,
  vsLight: vscodeLight,
  github: githubDark,
  githubDark,
  githubLight,
  dracula,
  oneDark,
  oneLight,
  nord,
  tokyoNight,
  /**
   * @deprecated Not a Night Owl theme: this is `tokyoNight` (`name: 'tokyo-night'`).
   * Codeshine ships no Night Owl theme. Use `themes.tokyoNight` instead.
   */
  nightOwl: tokyoNight,
  /**
   * @deprecated Not a Synthwave theme: this is `dracula` (`name: 'dracula'`).
   * Codeshine ships no Synthwave theme. Use `themes.dracula` instead.
   */
  synthwave: dracula,
  monokai,
  catppuccinMocha,
  catppuccinLatte,
  solarizedLight,
  highContrastDark,
  highContrastLight,
} as const;

export default allThemes;
