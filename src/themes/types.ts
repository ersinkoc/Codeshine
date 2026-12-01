/**
 * Theme types for Codeshine
 */

import type { Theme } from '../core/types.js';

export type {
  Theme,
  ThemeColors,
  TokenColors,
  ThemeFonts,
  ThemeSpacing,
  ThemeBorders,
} from '../core/types.js';

/**
 * Theme registry interface
 */
export interface ThemeRegistry {
  register(theme: Theme): void;
  get(name: string): Theme | undefined;
  has(name: string): boolean;
  getAll(): Theme[];
  getNames(): string[];
}

/**
 * CSS variables map
 */
export type CSSVariables = Record<string, string>;

/**
 * Theme injection options
 */
export interface ThemeInjectionOptions {
  scope?: string;
  id?: string;
}
