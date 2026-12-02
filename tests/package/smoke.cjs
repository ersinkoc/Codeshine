// CommonJS smoke test against the installed package.
const assert = require('node:assert/strict');
const codeshine = require('@oxog/codeshine');
const languages = require('@oxog/codeshine/languages');
const { lineLinksTransformer } = require('@oxog/codeshine/transformers');

const html = codeshine.highlight('const x = 1;', {
  language: 'javascript',
  transformers: [lineLinksTransformer],
});
assert.match(html, /<span class="cs-keyword"[^>]*>const<\/span>/);
assert.match(html, /id="L1"/);

assert.equal(languages.registerLanguage, codeshine.registerLanguage);
languages.registerLanguage(languages.rust);
assert.match(codeshine.highlight('fn main() {}', { language: 'rust' }), /cs-keyword/);

assert.equal(typeof codeshine.default, 'function');
assert.ok(
  !codeshine.highlight('<b>', { language: 'x"y', showLanguageBadge: true }).includes('x"y')
);

console.log('CJS smoke ok');
