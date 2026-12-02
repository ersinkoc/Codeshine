/**
 * Core type definitions for Codeshine
 */

/**
 * Token types for syntax highlighting
 */
export type TokenType =
  | 'keyword'
  | 'string'
  | 'number'
  | 'comment'
  | 'operator'
  | 'punctuation'
  | 'function'
  | 'variable'
  | 'class'
  | 'type'
  | 'constant'
  | 'property'
  | 'attribute'
  | 'tag'
  | 'regexp'
  | 'escape'
  | 'interpolation'
  | 'meta'
  | 'invalid'
  | 'plain'
  // Extended token types
  | 'decorator'
  | 'symbol'
  | 'label'
  | 'macro'
  | 'default'
  | 'builtin';

/**
 * A single token in the token stream
 */
export interface Token {
  type: TokenType;
  value: string;
  start: number;
  end: number;
  line: number;
  scopes?: string[] | undefined;
}

/**
 * Line range specification
 * Can be a single line number, a range string, or a tuple
 */
export type LineRange = number | string | [number, number];

/**
 * Diff lines configuration
 */
export interface DiffLines {
  added?: LineRange[];
  removed?: LineRange[];
  modified?: LineRange[];
}

/**
 * Range highlight specification
 */
export interface HighlightRange {
  line: number;
  start: number;
  end: number;
  className?: string;
  style?: string;
}

/**
 * Main highlight options
 */
export interface HighlightOptions {
  // Language
  language?: string | undefined;
  autoDetect?: boolean | undefined;

  // Theme
  theme?: string | Theme | undefined;

  // Line features
  lineNumbers?: boolean | undefined;
  startLine?: number | undefined;
  /**
   * Lines to highlight. Range strings expand to at most `MAX_RANGE_LINES`
   * (1,000,000) line numbers.
   */
  highlightLines?: LineRange[] | string | undefined;
  /**
   * Lines to focus (dim the rest). Range strings expand to at most
   * `MAX_RANGE_LINES` (1,000,000) line numbers.
   */
  focusLines?: LineRange[] | string | undefined;
  diffLines?: DiffLines | undefined;

  // Word features
  highlightWords?: string[] | undefined;
  highlightRanges?: HighlightRange[] | undefined;

  // UI features
  showLanguageBadge?: boolean | undefined;
  copyButton?: boolean | undefined;
  filename?: string | undefined;
  wrapLines?: boolean | undefined;
  maxHeight?: string | undefined;
  collapsible?: boolean | undefined;
  defaultCollapsed?: boolean | undefined;

  // Advanced
  tabSize?: number | undefined;
  /**
   * How many characters ahead a rule may look on a line longer than this
   * (default 2000). Lines up to this length tokenize exactly; on a longer
   * line a single token longer than about `matchWindow - 256` characters (a
   * data-URI image in a Markdown link, say) is split. A positive integer, or
   * `Infinity` for no bound: an unbounded look-ahead can make a long line of
   * hostile input quadratic, so raise it only for input you trust. Any other
   * value throws a RangeError.
   */
  matchWindow?: number | undefined;
  transformers?: Transformer[] | undefined;
}

/**
 * Theme definition
 */
export interface Theme {
  name: string;
  type: 'light' | 'dark';

  colors: ThemeColors;
  fonts?: ThemeFonts;
  spacing?: ThemeSpacing;
  borders?: ThemeBorders;
}

/**
 * Theme color configuration
 */
export interface ThemeColors {
  // Editor
  background: string;
  foreground: string;
  lineNumber: string;
  lineNumberActive: string;
  lineHighlight: string;
  selection: string;
  cursor: string;

  // Gutter
  gutterBackground: string;
  gutterBorder: string;

  // Diff
  diffAddedBackground: string;
  diffAddedText: string;
  diffRemovedBackground: string;
  diffRemovedText: string;
  diffModifiedBackground: string;
  diffModifiedText: string;

  // Focus mode
  focusDimmed: string;

  // Word highlight
  wordHighlight: string;

  // UI elements
  border: string;
  badgeBackground: string;
  badgeText: string;
  buttonBackground: string;
  buttonText: string;
  buttonHover: string;
  scrollbar: string;
  scrollbarHover: string;

  // Token colors
  tokens: TokenColors;
}

/**
 * Token color configuration
 */
export interface TokenColors {
  keyword: string;
  string: string;
  number: string;
  comment: string;
  operator: string;
  punctuation: string;
  function: string;
  variable: string;
  class: string;
  type: string;
  constant: string;
  property: string;
  attribute: string;
  tag: string;
  regexp: string;
  escape: string;
  interpolation: string;
  meta: string;
  invalid: string;
}

/**
 * Theme font configuration
 */
export interface ThemeFonts {
  family?: string;
  size?: string;
  lineHeight?: string | number;
  weight?: string | number;
}

/**
 * Theme spacing configuration
 */
export interface ThemeSpacing {
  padding?: string;
  lineNumberWidth?: string;
  gutterPadding?: string;
}

/**
 * Theme border configuration
 */
export interface ThemeBorders {
  radius?: string;
  width?: string;
}

/**
 * Tokenizer state for multi-line tokens
 */
export interface TokenizerState {
  inString?: boolean;
  stringDelimiter?: string | undefined;
  inComment?: boolean;
  commentType?: 'line' | 'block' | undefined;
  inTemplate?: boolean;
  templateDepth?: number;
  inRegex?: boolean;
  embeddedLanguage?: string | undefined;
  embeddedState?: TokenizerState | undefined;
  /**
   * HTML script-data escape state (`<!--` and `<script>` in script text).
   * Lives on the embedded language's state and clears with the region.
   */
  scriptEscape?: 'escaped' | 'double-escaped' | undefined;
  bracketStack?: string[];
}

/**
 * Options of `tokenize()` and `tokenizeLine()`
 */
export interface TokenizeOptions {
  /**
   * How many characters ahead a rule may look on a line longer than this
   * (default 2000). Lines up to this length tokenize exactly; on a longer
   * line a single token longer than about `matchWindow - 256` characters (a
   * data-URI image in a Markdown link, say) is split. A positive integer, or
   * `Infinity` for no bound: an unbounded look-ahead can make a long line of
   * hostile input quadratic, so raise it only for input you trust. Any other
   * value throws a RangeError.
   */
  matchWindow?: number | undefined;
}

/**
 * Result of tokenizing a single line
 */
export interface TokenizeResult {
  tokens: Token[];
  state: TokenizerState;
}

/**
 * Line data for transformers
 */
export interface LineData {
  number: number;
  content: string;
  tokens: Token[];
  attributes: Record<string, string | number | boolean>;
  classes: string[];
}

/**
 * Transformer interface for modifying the highlight pipeline
 */
export interface Transformer {
  name: string;
  pre?(code: string): string;
  token?(token: Token): Token | Token[] | null;
  line?(line: LineData): LineData;
  post?(html: string): string;
}

/**
 * Stream options for large files
 *
 * With `autoDetect`, the language is detected once from the whole document
 * before the first chunk and reused for every chunk, so a document can never be
 * rendered with different languages in different chunks.
 *
 * A chunk never ends inside a block comment or a multi-line string: it is
 * extended past `chunkSize` until the tokenizer state is closed, so streamed
 * output matches a single `highlight()` call. A construct left open at the end
 * of the input keeps the final chunk running to the last line.
 */
export interface StreamOptions extends HighlightOptions {
  chunkSize?: number;
  onChunk?: (html: string, progress: number) => void;
}

/**
 * Language detection result
 */
export interface DetectionResult {
  language: string;
  confidence: number;
}

/**
 * Codeshine instance options
 */
export interface CodeshineOptions {
  theme?: string | Theme;
  defaultLanguage?: string;
  lineNumbers?: boolean;
  plugins?: CodeshinePlugin[];
  languages?: LanguageDefinition[];
  themes?: Theme[];
  /**
   * Default `matchWindow` of this instance's highlight calls; a per-call
   * `matchWindow` overrides it. See `HighlightOptions.matchWindow`.
   */
  matchWindow?: number | undefined;
}

/**
 * Plugin interface
 */
export interface CodeshinePlugin {
  name: string;
  version?: string;

  onInit?(codeshine: CodeshineInstance): void;
  onBeforeHighlight?(
    code: string,
    options: HighlightOptions
  ): { code: string; options: HighlightOptions };
  onAfterTokenize?(tokens: Token[]): Token[];
  onBeforeRender?(tokens: Token[], options: HighlightOptions): Token[];
  onAfterRender?(html: string): string;

  languages?: LanguageDefinition[];
  themes?: Theme[];
  transformers?: Transformer[];
}

/**
 * Codeshine instance interface (for plugin type)
 */
export interface CodeshineInstance {
  highlight(code: string, options?: HighlightOptions): string;
  highlightAsync(code: string, options?: HighlightOptions): Promise<string>;
  highlightStream(code: string, options?: StreamOptions): AsyncGenerator<string, void, unknown>;
  setTheme(theme: string | Theme): CodeshineInstance;
  setLanguage(language: string): CodeshineInstance;
  registerLanguage(language: LanguageDefinition): CodeshineInstance;
  registerTheme(theme: Theme): CodeshineInstance;
  use(plugin: CodeshinePlugin): CodeshineInstance;
  getLanguages(): string[];
  getThemes(): string[];
  getTheme(): Theme;
}

// Forward declaration for language definition
import type { LanguageDefinition } from '../languages/types.js';
export type { LanguageDefinition };
