/**
 * Language definition types for Codeshine
 */

import type { TokenType } from '../core/types.js';

/**
 * Token pattern for matching syntax elements
 */
export interface TokenPattern {
  pattern: RegExp;
  type: TokenType;
  /**
   * The rule applies only at the start of a line (after indentation). A rule
   * is matched against the rest of the line, so its `^` means "at the current
   * position"; set this for a rule that belongs at the line start. The
   * bundled definitions set it for their rules that start with `^`.
   */
  lineStart?: boolean;
  scopes?: string[];
  captures?: (TokenType | null)[];
}

/**
 * String definition for language strings
 */
export interface StringDefinition {
  start: string | RegExp;
  end: string | RegExp;
  escape?: string;
  multiline?: boolean;
  /**
   * The string opens only where nothing but whitespace precedes it on the
   * line, and on later lines it closes only there too (Markdown code fences:
   * a ``` inside prose or inside the fenced code is text).
   */
  lineStart?: boolean;
  interpolation?: {
    start: string;
    end: string;
  };
}

/**
 * Comment definition for language comments
 */
export interface CommentDefinition {
  line?: string;
  block?: {
    start: string;
    end: string;
  };
}

/**
 * Bracket pair definition
 */
export interface BracketPair {
  open: string;
  close: string;
}

/**
 * Embedded language definition
 */
export interface EmbeddedLanguage {
  language: string;
  start: RegExp | string;
  end: RegExp | string;
  /**
   * Treat the region as HTML script text, applying the script-data escape
   * states of WHATWG HTML §13.2.5: `<!--` hides an inner `</script>` until
   * `-->` ends the comment-like text. Only html's `<script>` region declares
   * it; vue and svelte compilers end their script block at the first delimiter.
   */
  scriptEscapeStates?: boolean;
}

/**
 * Complete language definition
 */
export interface LanguageDefinition {
  name: string;
  aliases?: string[];
  extensions?: string[];
  mimeTypes?: string[];

  // Token rules
  keywords?: string[];
  /**
   * Keywords that are contextual rather than reserved: valid identifiers that
   * are highlighted as keywords in their keyword positions (`get x()`,
   * `for (const x of xs)`) but are callable names when followed by `(`.
   */
  contextualKeywords?: string[];
  typeKeywords?: string[];
  constants?: string[];
  builtins?: string[];
  operators?: string[] | RegExp;

  // Patterns (order matters - first match wins)
  patterns: TokenPattern[];

  // Brackets for matching
  brackets?: BracketPair[];

  // String handling
  strings?: StringDefinition[];

  // Comment handling
  comments?: CommentDefinition;

  // Embedded languages
  embeddedLanguages?: EmbeddedLanguage[];
  embedded?: EmbeddedLanguage[];
}

/**
 * Language registry interface
 */
export interface LanguageRegistry {
  register(language: LanguageDefinition): void;
  get(name: string): LanguageDefinition | undefined;
  has(name: string): boolean;
  getAll(): LanguageDefinition[];
  getNames(): string[];
  resolve(nameOrAlias: string): LanguageDefinition | undefined;
}
