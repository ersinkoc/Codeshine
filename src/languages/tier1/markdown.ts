/**
 * Markdown language definition
 */

import { defineBuiltinLang as defineLang } from '../builtin.js';

export const markdown = defineLang({
  name: 'markdown',
  aliases: ['md', 'mkd', 'mkdown'],
  extensions: ['.md', '.markdown', '.mkd', '.mkdown'],
  mimeTypes: ['text/markdown', 'text/x-markdown'],

  keywords: [],

  patterns: [
    // Headers
    { pattern: /^#{1,6}\s+.+$/m, type: 'keyword' },

    // Inline code
    { pattern: /`[^`\n]+`/, type: 'string' },

    // Bold
    { pattern: /\*\*[^*\n]+\*\*/, type: 'keyword' },
    { pattern: /__[^_\n]+__/, type: 'keyword' },

    // Italic
    { pattern: /\*[^*\n]+\*/, type: 'meta' },
    { pattern: /_[^_\n]+_/, type: 'meta' },

    // Strikethrough
    { pattern: /~~[^~\n]+~~/, type: 'comment' },

    // Links
    { pattern: /\[[^\]]+\]\([^)]+\)/, type: 'function' },

    // Images
    { pattern: /!\[[^\]]*\]\([^)]+\)/, type: 'function' },

    // Reference links
    { pattern: /\[[^\]]+\]\[[^\]]*\]/, type: 'function' },

    // Reference definitions
    { pattern: /^\[[^\]]+\]:\s+.+$/m, type: 'property' },

    // Blockquotes
    { pattern: /^>\s+.+$/m, type: 'comment' },

    // Unordered lists
    { pattern: /^[\s]*[-*+]\s+/m, type: 'operator' },

    // Ordered lists
    { pattern: /^[\s]*\d+\.\s+/m, type: 'operator' },

    // Horizontal rules
    { pattern: /^(?:[-*_]\s*){3,}$/m, type: 'comment' },

    // Task lists
    { pattern: /\[[ xX]\]/, type: 'constant' },

    // HTML tags (same rule as `<\/?[\w-]+[^<>]*>`, without its quadratic
    // backtracking over a long tag name)
    { pattern: /<\/?[\w-][^<>]*>/, type: 'tag' },

    // Autolinks
    { pattern: /<https?:\/\/[^>]+>/, type: 'function' },

    // Email autolinks
    { pattern: /<[^@\s<>]+@[^<>\s]+>/, type: 'function' },

    // Footnotes
    { pattern: /\[\^[^\]]+\]/, type: 'meta' },

    // Display math written on one line, inside text (`a $$x$$ b`)
    { pattern: /\$\$[^$\n]+\$\$/, type: 'string' },

    // Inline math
    { pattern: /\$[^$\n]+\$/, type: 'string' },
  ],

  // Fenced code blocks and `$$` display math are multi-line constructs.
  // Patterns are matched against a single line, so a construct written across
  // lines can only be tracked through the tokenizer's multi-line string state.
  // Both open and close only at the start of a line: a ``` or $$ inside prose
  // (or inside the fenced code) must not swallow the rest of the document.
  strings: [
    {
      start: '```',
      end: '```',
      multiline: true,
      lineStart: true,
    },
    {
      start: '$$',
      end: '$$',
      multiline: true,
      lineStart: true,
    },
  ],

  comments: {},

  brackets: [
    { open: '[', close: ']' },
    { open: '(', close: ')' },
  ],
});

export default markdown;
