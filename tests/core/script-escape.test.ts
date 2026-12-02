/**
 * HTML script-data escape states (WHATWG HTML §13.2.5) decide where an embedded
 * `<script>` region ends: comment-like text can hide an inner `</script>`.
 */

import { describe, it, expect } from 'vitest';
import { tokenize, tokenizeLine } from '../../src/core/tokenizer.js';
import { html } from '../../src/languages/tier1/html.js';
import type { Token } from '../../src/core/types.js';

/**
 * `const` is a javascript keyword but plain html text, so its token type tells
 * whether the word was read inside the script region or after it closed.
 */
const constTypes = (tokens: Token[]) =>
  tokens.filter((t) => t.value === 'const').map((t) => t.type);

const closingTags = (tokens: Token[]) =>
  tokens.filter((t) => t.type === 'tag' && /^<\/script/i.test(t.value)).map((t) => t.value);

describe('script-data escape states', () => {
  it('closes at the first </script> without a comment opener', () => {
    const tokens = tokenize('<script>const a</script> const', html);
    expect(constTypes(tokens)).toEqual(['keyword', 'variable']);
    expect(closingTags(tokens)).toEqual(['</script>']);
  });

  it('closes at </script> inside an escaped (<!--) section', () => {
    const tokens = tokenize('<script><!-- const a </script> const', html);
    expect(constTypes(tokens)).toEqual(['keyword', 'variable']);
    expect(closingTags(tokens)).toEqual(['</script>']);
  });

  it('leaves the escaped section at --> and closes at the next </script>', () => {
    const tokens = tokenize('<script><!-- a - b --> const a </script> const', html);
    expect(constTypes(tokens)).toEqual(['keyword', 'variable']);
    expect(closingTags(tokens)).toEqual(['</script>']);
  });

  it('does not close at a </script> hidden by <!-- <script>', () => {
    const tokens = tokenize(
      '<script><!-- <script> </script> const a = 1; --> </script> const',
      html
    );
    // The inner </script> only returns to the escaped state; --> then leaves it.
    expect(constTypes(tokens)).toEqual(['keyword', 'variable']);
    expect(closingTags(tokens)).toEqual(['</script>']);
  });

  it('leaves the double escaped state directly at -->', () => {
    const tokens = tokenize('<script><!-- <script> a - b < c --> const a </script> const', html);
    expect(constTypes(tokens)).toEqual(['keyword', 'variable']);
    expect(closingTags(tokens)).toEqual(['</script>']);
  });

  it('requires a delimiter after <script and </script', () => {
    // `<scripts>` does not enter the double escaped state, so </script> closes.
    const notDouble = tokenize('<script><!-- <scripts> const a </script> const', html);
    expect(constTypes(notDouble)).toEqual(['keyword', 'variable']);

    // `</scripts` does not leave the double escaped state.
    const stillDouble = tokenize(
      '<script><!-- <script\t</scripts> </script> const a --> </script> const',
      html
    );
    expect(constTypes(stillDouble)).toEqual(['keyword', 'variable']);
    expect(closingTags(stillDouble)).toEqual(['</script>']);
  });

  it('matches the script tag name case-insensitively', () => {
    const tokens = tokenize('<script><!-- <SCRIPT> </SCRIPT> const --> </script> const', html);
    expect(constTypes(tokens)).toEqual(['keyword', 'variable']);
  });

  it('carries the escape state across lines', () => {
    // `<script` at the end of a line is followed by a line break, a delimiter.
    const code = [
      '<script>',
      '<!-- <script',
      '</script>',
      'const a',
      '-->',
      '</script> const',
    ].join('\n');
    const tokens = tokenize(code, html);
    expect(tokens.filter((t) => t.value === 'const').map((t) => [t.line, t.type])).toEqual([
      [4, 'keyword'],
      [6, 'variable'],
    ]);
    expect(closingTags(tokens)).toEqual(['</script>']);
  });

  it('returns the escape state from tokenizeLine', () => {
    const first = tokenizeLine('<script><!--', 1, html);
    expect(first.state.embeddedLanguage).toBe('javascript');

    const second = tokenizeLine('</script> const', 2, html, first.state);
    expect(constTypes(second.tokens)).toEqual(['variable']);
    expect(second.state.embeddedLanguage).toBeUndefined();
  });
});
