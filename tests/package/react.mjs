// The React entry renders on the server (no DOM) from the installed package.
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { CodeBlock } from '@oxog/codeshine/react';

const markup = renderToString(
  createElement(CodeBlock, { code: 'const x = "<b>";', language: 'javascript', lineNumbers: true })
);
assert.match(markup, /cs-keyword/);
assert.ok(!markup.includes('"<b>"'));
console.log('React SSR smoke ok');
