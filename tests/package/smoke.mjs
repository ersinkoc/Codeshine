// Smoke test against the installed package (run by scripts/check-package.mjs).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as codeshine from '@oxog/codeshine';
import * as languages from '@oxog/codeshine/languages';
import * as themes from '@oxog/codeshine/themes';
import { python } from '@oxog/codeshine/languages/tier2/python';

const { highlight, Codeshine, registerLanguage, getLanguage, detectLanguage } = codeshine;

// Basic highlighting.
const html = highlight('const x = 1;', { language: 'javascript' });
assert.match(html, /^<pre class="cs-codeblock"/);
assert.match(html, /<span class="cs-keyword"[^>]*>const<\/span>/);

// Escaping: code, unknown language badge, filename.
const evil = highlight('</code><script>alert("a&b")</script>', {
  language: '<img src=x onerror=alert(1)>',
  showLanguageBadge: true,
  filename: '"><svg onload=alert(1)>',
});
assert.ok(!evil.includes('<script>'));
assert.ok(!evil.includes('<img'));
assert.ok(!evil.includes('<svg'));
assert.ok(evil.includes('&amp;'));

// Unknown language falls back to escaped plain text.
assert.match(
  highlight('a < b', { language: 'no-such-language' }),
  /<span class="cs-plain">a &lt; b<\/span>/
);

// One module instance across entry points: a language registered through the
// subpath is visible to highlight() from the main entry.
assert.equal(languages.registerLanguage, registerLanguage);
assert.equal(themes.githubDark, codeshine.githubDark);
assert.equal(python, languages.python);
languages.registerLanguage(python);
assert.equal(getLanguage('python'), python);
assert.match(highlight('def f(): pass', { language: 'python' }), /cs-keyword/);

// Same under the "browser" condition used by bundlers.
const browserCheck = `
  import * as main from '@oxog/codeshine';
  import * as langs from '@oxog/codeshine/languages';
  if (main.registerLanguage !== langs.registerLanguage) throw new Error('browser condition loads two copies');
  langs.registerLanguage(langs.python);
  if (!main.highlight('def f(): pass', { language: 'python' }).includes('cs-keyword')) throw new Error('registry not shared');
`;
execFileSync(
  process.execPath,
  ['--conditions=browser', '--input-type=module', '-e', browserCheck],
  { stdio: 'inherit' }
);

// Class API, detection, version metadata.
assert.match(
  new Codeshine({ defaultLanguage: 'typescript' }).highlight('let a: number'),
  /cs-keyword/
);
assert.equal(detectLanguage('def main():\n    print("hi")\n').language, 'python');
const require = createRequire(import.meta.url);
const manifest = JSON.parse(readFileSync(require.resolve('@oxog/codeshine/package.json'), 'utf8'));
assert.equal(manifest.name, '@oxog/codeshine');

// The CDN bundles are shipped.
const iife = readFileSync(
  new URL('./node_modules/@oxog/codeshine/dist/browser/codeshine.iife.min.js', import.meta.url),
  'utf8'
);
assert.ok(iife.includes('Codeshine'));

console.log('ESM smoke ok');
