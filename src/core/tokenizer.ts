/**
 * Hybrid tokenization engine for Codeshine
 */

import type { Token, TokenType, TokenizerState, TokenizeOptions, TokenizeResult } from './types.js';
import type { EmbeddedLanguage, LanguageDefinition, StringDefinition } from '../languages/types.js';
import { getLanguage } from '../languages/registry.js';
import { isLegacyInertPattern } from '../languages/builtin.js';
import { escapeRegExp } from '../utils/escape.js';

/**
 * Resolves the name of an embedded language (e.g. the `javascript` inside an
 * HTML `<script>`) to its definition. Defaults to the global registry; a
 * `Codeshine` instance passes its own registry.
 */
export type LanguageResolver = (name: string) => LanguageDefinition | undefined;

/**
 * Default tokenizer state
 */
function createDefaultState(): TokenizerState {
  return {
    inString: false,
    stringDelimiter: undefined,
    inComment: false,
    commentType: undefined,
    inTemplate: false,
    templateDepth: 0,
    inRegex: false,
    embeddedLanguage: undefined,
    bracketStack: [],
  };
}

/**
 * Create a token
 */
function createToken(
  type: TokenType,
  value: string,
  start: number,
  line: number,
  scopes?: string[]
): Token {
  return {
    type,
    value,
    start,
    end: start + value.length,
    line,
    scopes,
  };
}

/**
 * Match keywords in a string
 */
function matchKeyword(
  word: string,
  keywords: string[] | undefined,
  typeKeywords: string[] | undefined,
  constants: string[] | undefined
): TokenType | null {
  if (keywords?.includes(word)) {
    return 'keyword';
  }
  if (typeKeywords?.includes(word)) {
    return 'type';
  }
  if (constants?.includes(word)) {
    return 'constant';
  }
  return null;
}

/**
 * Whether a word is a declared contextual keyword that is being called.
 *
 * `get`, `set`, `async`, `of` and `from` are keywords only in specific
 * positions; as identifiers they stay callable, so a call belongs to the
 * language's call pattern rather than to the keyword rule.
 */
function isContextualCall(
  word: string,
  pos: number,
  line: string,
  contextualKeywords: string[] | undefined
): boolean {
  if (!contextualKeywords?.includes(word)) return false;
  return /^\s*\(/.test(line.slice(pos + word.length));
}

/**
 * Find string definition that matches at position
 */
function findStringStart(
  code: string,
  pos: number,
  strings: StringDefinition[] | undefined,
  lineIndent: number,
  matchWindow: number
): StringDefinition | null {
  if (!strings) return null;

  for (const strDef of strings) {
    // `lineIndent` is the index of the line's first non-whitespace character.
    if (strDef.lineStart && pos !== lineIndent) continue;
    if (typeof strDef.start === 'string') {
      if (code.slice(pos, pos + strDef.start.length) === strDef.start) {
        return strDef;
      }
    } else if (matchAtStart(code.slice(pos), strDef.start, matchWindow) !== null) {
      return strDef;
    }
  }
  return null;
}

/**
 * Sticky (`y`) clones of declared patterns, keyed by the declaration.
 *
 * A sticky regex only tries the position given by `lastIndex`, so testing a
 * rule at the current position costs what the match costs. The historical
 * `text.slice(pos).match(re)` + `index === 0` check let an unanchored rule scan
 * the whole rest of the line on every position, which made a long line
 * (minified code) quadratic.
 */
const stickyPatterns = new WeakMap<RegExp, RegExp>();

function toSticky(pattern: RegExp): RegExp {
  let sticky = stickyPatterns.get(pattern);
  if (!sticky) {
    sticky = new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, '') + 'y');
    stickyPatterns.set(pattern, sticky);
  }
  return sticky;
}

/**
 * How far ahead of the current position a rule is matched on a long line
 * (the default of the `matchWindow` option).
 *
 * A rule whose opener never finds its closer (`[` without `]`) scans to the
 * end of the line, and it is tried again at every later opener: quadratic in
 * the line length (13 s for a 100 KB line of `[^`). A rule therefore sees at
 * most this many characters; a shorter rest of the line is matched whole, so
 * lines up to this length tokenize exactly as before.
 */
export const DEFAULT_MATCH_WINDOW = 2000;

/**
 * Validate a `matchWindow` option: a positive integer, or `Infinity` for an
 * unbounded look-ahead. `undefined` selects DEFAULT_MATCH_WINDOW.
 */
export function resolveMatchWindow(matchWindow: unknown): number {
  if (matchWindow === undefined) return DEFAULT_MATCH_WINDOW;
  if (
    typeof matchWindow !== 'number' ||
    !(matchWindow === Infinity || (Number.isInteger(matchWindow) && matchWindow > 0))
  ) {
    throw new RangeError(
      `matchWindow must be a positive integer or Infinity, got ${
        typeof matchWindow === 'number' ? String(matchWindow) : typeof matchWindow
      }`
    );
  }
  return matchWindow;
}

/**
 * A windowed match that ends this close to the window's end may depend on the
 * text cut off (`.+$`, a lookahead), so it is redone on the whole rest.
 */
const WINDOW_MARGIN = 256;

/**
 * Run `sticky` at `at` in `text`, looking at most `matchWindow` characters ahead
 * (see DEFAULT_MATCH_WINDOW). An infinite window always matches the whole rest.
 */
function execWindowed(
  sticky: RegExp,
  text: string,
  at: number,
  matchWindow: number
): string | null {
  if (text.length - at > matchWindow) {
    sticky.lastIndex = at;
    const windowed = sticky.exec(text.slice(0, at + matchWindow));
    // A match longer than the window is not found on such a line: the text
    // falls to the next rule (an accepted bound; see DEFAULT_MATCH_WINDOW)
    if (windowed === null) return null;
    if (windowed[0].length < matchWindow - WINDOW_MARGIN) return windowed[0];
  }
  sticky.lastIndex = at;
  const match = sticky.exec(text);
  return match ? match[0] : null;
}

/**
 * Match `pattern` at the start of `text` (the text that follows the current
 * position), or return null. `^` and `\b` see `text` exactly as the former
 * slice-and-match did, so declarations keep their meaning.
 */
function matchAtStart(text: string, pattern: RegExp, matchWindow: number): string | null {
  // Up to 1.1.0 a rule declared with `/g` never matched here. Many bundled
  // definitions declare their rules that way; those stay inert so that their
  // output does not change. Any other `/g` or `/y` rule (a custom language)
  // is matched like the same rule without the flag: `toSticky` drops both.
  if (pattern.global && isLegacyInertPattern(pattern)) return null;
  return execWindowed(toSticky(pattern), text, 0, matchWindow);
}

/**
 * Characters that continue an identifier.
 */
function isIdentifierChar(char: string): boolean {
  return char !== '' && /[A-Za-z0-9_$]/.test(char);
}

/**
 * Whether a match ends in the middle of an identifier.
 *
 * A greedy word class followed by a negative lookahead can backtrack out of
 * the lookahead's failure: `/\w+(?!\s*\()/` on `a.field()` matches `fiel`,
 * because the lookahead then sees `d`. Accepting that match splits one
 * identifier across two tokens, so the match is left to the next rule (or to
 * the identifier fallback), which consumes the whole word.
 */
function splitsIdentifier(line: string, pos: number, text: string): boolean {
  if (text.length === 0) return false;
  return (
    isIdentifierChar(text.charAt(text.length - 1)) &&
    isIdentifierChar(line.charAt(pos + text.length))
  );
}

/**
 * Match a custom pattern at `pos`, preserving lookbehind context.
 *
 * Patterns that do not start with a lookbehind keep the historical slice path,
 * so `^`-anchored and lookahead-only rules behave exactly as before.
 */
function matchPatternAt(
  line: string,
  pos: number,
  pattern: RegExp,
  matchWindow: number
): string | null {
  let text: string | null;

  if (!/^\(\?<[=!]/.test(pattern.source)) {
    text = matchAtStart(line.slice(pos), pattern, matchWindow);
  } else {
    // A lookbehind asserts on the text just before the match, so these rules
    // are evaluated against the whole line, anchored at `pos`.
    text = execWindowed(toSticky(pattern), line, pos, matchWindow);
  }

  if (text === null) return null;
  return splitsIdentifier(line, pos, text) ? null : text;
}

/**
 * An embedded delimiter may be declared as a string or a RegExp.
 */
function toRegExp(delimiter: RegExp | string): RegExp {
  return delimiter instanceof RegExp ? delimiter : new RegExp(escapeRegExp(delimiter));
}

/**
 * Index of the first match of an end delimiter in `text`, or -1.
 */
function matchEndDelimiter(text: string, end: RegExp): number {
  // A custom `/g` or `/y` delimiter is searched without the flag (with `/g`,
  // `match` reports no index); bundled ones keep their historical behaviour.
  const pattern =
    (end.global || end.sticky) && !isLegacyInertPattern(end)
      ? new RegExp(end.source, end.flags.replace(/[gy]/g, ''))
      : end;
  const match = text.match(pattern);
  return match && match.index !== undefined ? match.index : -1;
}

/**
 * Embedded region declarations of a language.
 *
 * `embedded` is the older spelling of the same field; several definitions
 * (vue, svelte, handlebars) still declare their regions there, so both must be
 * honoured. `embeddedLanguages` wins when a language declares both.
 */
function embeddedDefinitions(language: LanguageDefinition): EmbeddedLanguage[] {
  return language.embeddedLanguages ?? language.embedded ?? [];
}

/**
 * Find an embedded language region starting at position
 */
function findEmbeddedStart(
  line: string,
  pos: number,
  language: LanguageDefinition,
  matchWindow: number
): { def: EmbeddedLanguage; text: string } | null {
  for (const def of embeddedDefinitions(language)) {
    const start = toRegExp(def.start);
    // A delimiter that matches the empty string cannot delimit a region
    // (handlebars declares `{ language: 'html', start: '', end: '' }\`);
    // accepting it would open a region at every position.
    if (matchAtStart('', start, matchWindow) !== null) continue;

    const text = matchAtStart(line.slice(pos), start, matchWindow);
    if (text !== null) {
      return { def, text };
    }
  }
  return null;
}

/**
 * Whether `pattern` matches exactly at `pos`.
 */
function matchesAt(text: string, pos: number, pattern: RegExp): boolean {
  const sticky = toSticky(pattern);
  sticky.lastIndex = pos;
  return sticky.test(text);
}

/**
 * Characters that terminate the "script" temp buffer of the double escape
 * start / end states (WHATWG HTML §13.2.5.26, §13.2.5.31).
 */
const SCRIPT_TAG_DELIMITER = /[\t\n\f />]/;

/**
 * Whether `<script` or `</script` (case-insensitive) is followed by a delimiter
 * at `pos`. The end of the line counts as a delimiter: the tokenizer splits on
 * newlines, and a line break is one of the characters in the spec's set.
 */
function isScriptTagAt(text: string, pos: number, prefix: '<script' | '</script'): boolean {
  if (text.slice(pos, pos + prefix.length).toLowerCase() !== prefix) return false;
  const after = text.charAt(pos + prefix.length);
  return after === '' || SCRIPT_TAG_DELIMITER.test(after);
}

/**
 * Find where the host's end delimiter closes a `<script>` region, honouring the
 * HTML script-data escape states (WHATWG HTML §13.2.5):
 *
 *   script data         -- `<!--`              --> escaped
 *                       -- `</script` + delim --> closes the element
 *   script data escaped -- `-->`               --> script data
 *                       -- `<script` + delim   --> double escaped
 *                       -- `</script` + delim  --> closes the element
 *   script data double  -- `-->`               --> script data
 *     escaped           -- `</script` + delim  --> escaped (not a close)
 *
 * The HTML tokenizer works on raw text, so these sequences count inside
 * JavaScript strings and comments too. `state.scriptEscape` carries the state
 * across lines. Returns the index of the closing delimiter, or -1 when the rest
 * of the line is script text.
 */
function scanScriptEnd(text: string, state: TokenizerState, end: RegExp): number {
  let escape = state.scriptEscape;
  let pos = 0;

  while (pos < text.length) {
    const char = text[pos];

    if (escape === 'double-escaped') {
      if (char === '-' && text.startsWith('-->', pos)) {
        escape = undefined;
        pos += 3;
      } else if (char === '<' && isScriptTagAt(text, pos, '</script')) {
        escape = 'escaped';
        pos += '</script'.length;
      } else {
        pos++;
      }
      continue;
    }

    if (escape === 'escaped') {
      if (char === '-' && text.startsWith('-->', pos)) {
        escape = undefined;
        pos += 3;
      } else if (char === '<' && matchesAt(text, pos, end)) {
        state.scriptEscape = escape;
        return pos;
      } else if (char === '<' && isScriptTagAt(text, pos, '<script')) {
        escape = 'double-escaped';
        pos += '<script'.length;
      } else {
        pos++;
      }
      continue;
    }

    if (char === '<' && matchesAt(text, pos, end)) {
      state.scriptEscape = undefined;
      return pos;
    }
    if (char === '<' && text.startsWith('<!--', pos)) {
      escape = 'escaped';
      pos += '<!--'.length;
      continue;
    }
    pos++;
  }

  state.scriptEscape = escape;
  return -1;
}

/**
 * Check if position is at string end
 */
function isStringEnd(
  code: string,
  pos: number,
  strDef: StringDefinition,
  escapeActive: boolean,
  matchWindow: number
): boolean {
  if (escapeActive) return false;

  if (typeof strDef.end === 'string') {
    return code.slice(pos, pos + strDef.end.length) === strDef.end;
  }
  return matchAtStart(code.slice(pos), strDef.end, matchWindow) !== null;
}

/**
 * Scan string contents from `from` to the end delimiter or the end of the line.
 *
 * Shared by a string opened on this line and one continued from a previous
 * line, so interpolations are recognised on every line of a multi-line string.
 * With `endAt`, only an end delimiter starting at that index counts.
 */
function scanString(
  line: string,
  from: number,
  strDef: StringDefinition,
  lineNumber: number,
  matchWindow: number,
  endAt?: number
): { endIndex: number; interpolations: Token[] } {
  const interpolations: Token[] = [];
  let i = from;
  let escaped = false;

  while (i < line.length) {
    if (escaped) {
      escaped = false;
      i++;
      continue;
    }

    if (strDef.escape && line[i] === strDef.escape) {
      escaped = true;
      i++;
      continue;
    }

    // Check for interpolation
    if (strDef.interpolation) {
      const interpStart = strDef.interpolation.start;
      if (interpStart.length > 0 && line.slice(i, i + interpStart.length) === interpStart) {
        // Find matching end
        let depth = 1;
        let interpEnd = i + interpStart.length;
        while (interpEnd < line.length && depth > 0) {
          if (
            line.slice(interpEnd, interpEnd + strDef.interpolation.end.length) ===
            strDef.interpolation.end
          ) {
            depth--;
            if (depth === 0) {
              interpEnd += strDef.interpolation.end.length;
              break;
            }
          } else if (line[interpEnd] === '{') {
            depth++;
          }
          interpEnd++;
        }
        interpolations.push(createToken('interpolation', line.slice(i, interpEnd), i, lineNumber));
        i = interpEnd;
        continue;
      }
    }

    if (
      (endAt === undefined || i === endAt) &&
      isStringEnd(line, i, strDef, escaped, matchWindow)
    ) {
      return { endIndex: i, interpolations };
    }

    i++;
  }

  return { endIndex: -1, interpolations };
}

/**
 * Tokenize a single line
 *
 * `options.matchWindow` bounds how far ahead a rule looks on a long line (see
 * `TokenizeOptions`); an invalid value throws a RangeError.
 */
export function tokenizeLine(
  line: string,
  lineNumber: number,
  language: LanguageDefinition,
  state: TokenizerState = createDefaultState(),
  resolveLanguage: LanguageResolver = getLanguage,
  options: TokenizeOptions = {}
): TokenizeResult {
  return tokenizeLineWith(
    line,
    lineNumber,
    language,
    state,
    resolveLanguage,
    resolveMatchWindow(options.matchWindow)
  );
}

/**
 * Tokenize a single line with an already validated match window.
 */
function tokenizeLineWith(
  line: string,
  lineNumber: number,
  language: LanguageDefinition,
  state: TokenizerState,
  resolveLanguage: LanguageResolver,
  matchWindow: number
): TokenizeResult {
  const tokens: Token[] = [];
  let pos = 0;
  const currentState = { ...state };

  // Index of the first non-whitespace character (line-start strings).
  const lineIndent = line.length - line.trimStart().length;

  // Add string tokens for line[from, to), split around its interpolations
  const pushString = (from: number, to: number, interpolations: Token[]): void => {
    let lastEnd = from;
    for (const interpToken of interpolations) {
      if (interpToken.start > lastEnd) {
        tokens.push(
          createToken('string', line.slice(lastEnd, interpToken.start), lastEnd, lineNumber)
        );
      }
      tokens.push(interpToken);
      lastEnd = interpToken.end;
    }
    if (lastEnd < to) {
      tokens.push(createToken('string', line.slice(lastEnd, to), lastEnd, lineNumber));
    }
  };

  // Helper to add plain token for unmatched text
  const addPlainToken = (value: string, start: number): void => {
    if (value.length > 0) {
      tokens.push(createToken('plain', value, start, lineNumber));
    }
  };

  /**
   * Tokenize the current embedded language region from `pos`.
   *
   * Returns true when the host's end delimiter closed the region (the host loop
   * resumes at `pos`), false when the rest of the line belongs to the region.
   */
  const processEmbeddedRegion = (): boolean => {
    const embedded = resolveLanguage(currentState.embeddedLanguage ?? '');
    const embeddedDef = embeddedDefinitions(language).find(
      (def) => def.language === currentState.embeddedLanguage
    );

    if (!embedded || !embeddedDef) {
      // A declaration whose definition was never loaded: fall back to the host.
      currentState.embeddedLanguage = undefined;
      currentState.embeddedState = undefined;
      return true;
    }

    const rest = line.slice(pos);
    const innerState = currentState.embeddedState ?? createDefaultState();
    const endDelimiter = toRegExp(embeddedDef.end);
    // A `<script>` region is HTML script text, where comment-like text can hide
    // an inner `</script>` (§13.2.5); every other region, including vue and
    // svelte script blocks, ends at the first delimiter.
    const endIndex = embeddedDef.scriptEscapeStates
      ? scanScriptEnd(rest, innerState, endDelimiter)
      : matchEndDelimiter(rest, endDelimiter);
    const segmentLength = endIndex === -1 ? rest.length : endIndex;
    const segment = rest.slice(0, segmentLength);

    if (segment.length > 0) {
      const result = tokenizeLineWith(
        segment,
        lineNumber,
        embedded,
        innerState,
        resolveLanguage,
        matchWindow
      );
      for (const token of result.tokens) {
        tokens.push({
          ...token,
          start: token.start + pos,
          end: token.end + pos,
        });
      }
      currentState.embeddedState = result.state;
    } else {
      currentState.embeddedState = innerState;
    }

    pos += segmentLength;

    if (endIndex !== -1) {
      // The host's end delimiter closes the region; the host resumes here.
      currentState.embeddedLanguage = undefined;
      currentState.embeddedState = undefined;
      return true;
    }

    return false;
  };

  // Process an embedded language region that started on a previous line
  if (currentState.embeddedLanguage && !processEmbeddedRegion()) {
    return { tokens, state: currentState };
  }

  // Process block comment continuation
  if (currentState.inComment && currentState.commentType === 'block') {
    const blockEnd = language.comments?.block?.end;
    if (blockEnd) {
      const endPos = line.indexOf(blockEnd, pos);
      if (endPos !== -1) {
        tokens.push(createToken('comment', line.slice(0, endPos + blockEnd.length), 0, lineNumber));
        pos = endPos + blockEnd.length;
        currentState.inComment = false;
        currentState.commentType = undefined;
      } else {
        tokens.push(createToken('comment', line, 0, lineNumber));
        return { tokens, state: currentState };
      }
    }
  }

  // Process multi-line string continuation
  if (currentState.inString && currentState.stringDelimiter) {
    const strDef = language.strings?.find((s) => {
      if (typeof s.start === 'string') {
        return s.start === currentState.stringDelimiter;
      }
      return false;
    });

    if (strDef) {
      // A line-start string (a Markdown fence) closes only at the line start.
      const scan = scanString(
        line,
        pos,
        strDef,
        lineNumber,
        matchWindow,
        strDef.lineStart ? lineIndent : undefined
      );

      if (scan.endIndex !== -1) {
        const endStr = typeof strDef.end === 'string' ? strDef.end : '';
        const endPos = scan.endIndex + endStr.length;
        pushString(0, endPos, scan.interpolations);
        pos = endPos;
        currentState.inString = false;
        currentState.stringDelimiter = undefined;
      } else {
        pushString(0, line.length, scan.interpolations);
        return { tokens, state: currentState };
      }
    }
  }

  // Main tokenization loop
  while (pos < line.length) {
    const char = line[pos];
    let matched = false;

    // Skip whitespace
    if (char === ' ' || char === '\t') {
      let wsEnd = pos + 1;
      while (wsEnd < line.length && (line[wsEnd] === ' ' || line[wsEnd] === '\t')) {
        wsEnd++;
      }
      tokens.push(createToken('plain', line.slice(pos, wsEnd), pos, lineNumber));
      pos = wsEnd;
      continue;
    }

    // Check for line comment
    const lineComment = language.comments?.line;
    if (lineComment && line.slice(pos, pos + lineComment.length) === lineComment) {
      tokens.push(createToken('comment', line.slice(pos), pos, lineNumber));
      break;
    }

    // Check for block comment start
    const blockComment = language.comments?.block;
    if (blockComment && line.slice(pos, pos + blockComment.start.length) === blockComment.start) {
      const endPos = line.indexOf(blockComment.end, pos + blockComment.start.length);
      if (endPos !== -1) {
        tokens.push(
          createToken('comment', line.slice(pos, endPos + blockComment.end.length), pos, lineNumber)
        );
        pos = endPos + blockComment.end.length;
      } else {
        tokens.push(createToken('comment', line.slice(pos), pos, lineNumber));
        currentState.inComment = true;
        currentState.commentType = 'block';
        break;
      }
      continue;
    }

    // Check for string start
    const strDef = findStringStart(line, pos, language.strings, lineIndent, matchWindow);
    if (strDef) {
      const startStr = typeof strDef.start === 'string' ? strDef.start : '';
      const startLen = startStr.length || 1;
      const scan = scanString(line, pos + startLen, strDef, lineNumber, matchWindow);

      if (scan.endIndex !== -1 || !strDef.multiline) {
        const endStr = typeof strDef.end === 'string' ? strDef.end : '';
        const strEnd = scan.endIndex === -1 ? line.length : scan.endIndex + (endStr.length || 1);
        pushString(pos, strEnd, scan.interpolations);
        pos = strEnd;
      } else {
        pushString(pos, line.length, scan.interpolations);
        currentState.inString = true;
        currentState.stringDelimiter = startStr;
        break;
      }
      continue;
    }

    // Check for an embedded language region start (e.g. <script> in HTML)
    const embeddedStart = findEmbeddedStart(line, pos, language, matchWindow);
    if (embeddedStart) {
      tokens.push(createToken('tag', embeddedStart.text, pos, lineNumber));
      pos += embeddedStart.text.length;
      currentState.embeddedLanguage = embeddedStart.def.language;
      currentState.embeddedState = createDefaultState();
      if (!processEmbeddedRegion()) {
        return { tokens, state: currentState };
      }
      continue;
    }

    // Declared reserved words take precedence over identifier-shaped patterns:
    // the javascript "Function call" pattern would otherwise type `if (`,
    // `for (` and `while (` as functions. A word after a dot is member access
    // (`promise.catch(fn)`), and a contextual keyword that is called (`get(`,
    // `of(`, `async(`) is an ordinary callable identifier, so keywords do not
    // win in either case.
    if (line[pos - 1] !== '.') {
      const wordMatch = line.slice(pos).match(/^[a-zA-Z_$][a-zA-Z0-9_$]*/);
      const word = wordMatch?.[0];
      const keywordType =
        word && !isContextualCall(word, pos, line, language.contextualKeywords)
          ? matchKeyword(word, language.keywords, language.typeKeywords, language.constants)
          : null;
      if (word && keywordType) {
        tokens.push(createToken(keywordType, word, pos, lineNumber));
        pos += word.length;
        continue;
      }
    }

    // Check custom patterns
    for (const pattern of language.patterns) {
      // A line-start rule (a Markdown heading, a diff `+` line) applies only
      // where nothing but indentation precedes the position.
      if (pattern.lineStart && pos !== 0 && pos !== lineIndent) continue;
      const text = matchPatternAt(line, pos, pattern.pattern, matchWindow);
      if (text) {
        tokens.push(createToken(pattern.type, text, pos, lineNumber, pattern.scopes));
        pos += text.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    // Check for identifier (word)
    const wordMatch = line.slice(pos).match(/^[a-zA-Z_$][a-zA-Z0-9_$]*/);
    if (wordMatch) {
      const word = wordMatch[0];
      const keywordType = matchKeyword(
        word,
        language.keywords,
        language.typeKeywords,
        language.constants
      );
      if (keywordType) {
        tokens.push(createToken(keywordType, word, pos, lineNumber));
      } else {
        // Check if it's a function call
        const afterWord = line.slice(pos + word.length).trimStart();
        if (afterWord.startsWith('(')) {
          tokens.push(createToken('function', word, pos, lineNumber));
        } else if (/^[A-Z]/.test(word)) {
          tokens.push(createToken('class', word, pos, lineNumber));
        } else {
          tokens.push(createToken('variable', word, pos, lineNumber));
        }
      }
      pos += word.length;
      continue;
    }

    // Check for number
    const numMatch = line
      .slice(pos)
      .match(/^(?:0x[\da-fA-F]+|0b[01]+|0o[0-7]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/);
    if (numMatch) {
      tokens.push(createToken('number', numMatch[0], pos, lineNumber));
      pos += numMatch[0].length;
      continue;
    }

    // Check for operators
    if (language.operators) {
      if (language.operators instanceof RegExp) {
        const op = matchAtStart(line.slice(pos), language.operators, matchWindow);
        if (op) {
          tokens.push(createToken('operator', op, pos, lineNumber));
          pos += op.length;
          continue;
        }
      } else {
        const sortedOps = [...language.operators].sort((a, b) => b.length - a.length);
        for (const op of sortedOps) {
          if (line.slice(pos, pos + op.length) === op) {
            tokens.push(createToken('operator', op, pos, lineNumber));
            pos += op.length;
            matched = true;
            break;
          }
        }
        if (matched) continue;
      }
    }

    // Check for punctuation
    const punctMatch = line.slice(pos).match(/^[{}[\]();,.:]/);
    if (punctMatch) {
      tokens.push(createToken('punctuation', punctMatch[0], pos, lineNumber));
      pos += punctMatch[0].length;
      continue;
    }

    // Unknown character - add as plain
    addPlainToken(char ?? '', pos);
    pos++;
  }

  return { tokens, state: currentState };
}

/**
 * Tokenize complete code
 *
 * `options.matchWindow` bounds how far ahead a rule looks on a long line (see
 * `TokenizeOptions`); an invalid value throws a RangeError.
 */
export function tokenize(
  code: string,
  language: LanguageDefinition,
  resolveLanguage: LanguageResolver = getLanguage,
  options: TokenizeOptions = {}
): Token[] {
  const matchWindow = resolveMatchWindow(options.matchWindow);
  const lines = code.split('\n');
  const allTokens: Token[] = [];
  let state = createDefaultState();

  for (let i = 0; i < lines.length; i++) {
    const isLast = i === lines.length - 1;
    const rawLine = lines[i] ?? '';
    // A CRLF line break belongs to the newline token, not to the line's text:
    // a `\r` left in a token reaches the HTML, where it parses as another line feed.
    const crlf = !isLast && rawLine.endsWith('\r');
    const line = crlf ? rawLine.slice(0, -1) : rawLine;
    const result = tokenizeLineWith(line, i + 1, language, state, resolveLanguage, matchWindow);
    allTokens.push(...result.tokens);
    state = result.state;

    // Add newline token between lines (except for last line)
    if (!isLast) {
      allTokens.push(createToken('plain', crlf ? '\r\n' : '\n', line.length, i + 1));
    }
  }

  return allTokens;
}

/**
 * Get tokens grouped by line
 */
export function getTokensByLine(tokens: Token[]): Map<number, Token[]> {
  const byLine = new Map<number, Token[]>();

  for (const token of tokens) {
    const lineTokens = byLine.get(token.line);
    if (lineTokens) {
      lineTokens.push(token);
    } else {
      byLine.set(token.line, [token]);
    }
  }

  return byLine;
}

export { createDefaultState };
