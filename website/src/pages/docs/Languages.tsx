import { CodeBlock } from '@/components/code/CodeBlock';
import {
  tier1Languages,
  tier2Languages,
  tier3Languages,
  tier4Languages,
  tier5Languages,
  tier6Languages,
  tier7Languages,
} from '@oxog/codeshine/languages';

// Read from the package itself, so this page lists exactly the languages @oxog/codeshine ships.
const LANGUAGE_TIERS = [
  { name: 'Tier 1 (Core, registered automatically)', languages: tier1Languages },
  { name: 'Tier 2 (Popular)', languages: tier2Languages },
  { name: 'Tier 3 (Web/Config)', languages: tier3Languages },
  { name: 'Tier 4 (Data)', languages: tier4Languages },
  { name: 'Tier 5 (Extended)', languages: tier5Languages },
  { name: 'Tier 6 (Additional)', languages: tier6Languages },
  { name: 'Tier 7 (Specialized)', languages: tier7Languages },
];

const TOTAL_LANGUAGES = LANGUAGE_TIERS.reduce((sum, tier) => sum + tier.languages.length, 0);

export function Languages() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-4">Languages</h1>
        <p className="text-lg text-muted-foreground">
          Codeshine ships {TOTAL_LANGUAGES} language definitions. The 8 Tier 1 languages are registered
          automatically; register any other language once before you use it.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Specifying Language</h2>
        <p className="text-muted-foreground">
          Use the <code className="px-1.5 py-0.5 rounded bg-muted font-mono text-sm">language</code> option.
          An unknown or unregistered name renders as escaped plain text.
        </p>
        <CodeBlock
          code={`import { highlight, registerLanguage } from '@oxog/codeshine';
import { python, rust } from '@oxog/codeshine/languages';

// Tier 1 languages work right away
highlight(code, { language: 'typescript' });

// Every other language is registered once first
registerLanguage(python);
registerLanguage(rust);
highlight(code, { language: 'python' });
highlight(code, { language: 'rust' });`}
          language="javascript"
        />
      </section>

      <section className="space-y-6">
        <h2 className="text-2xl font-semibold">Supported Languages</h2>
        <p className="text-muted-foreground">
          The names below are the values to pass as <code className="px-1.5 py-0.5 rounded bg-muted font-mono text-sm">language</code>{' '}
          (hover one to see its aliases). Each tier is exported as an array from{' '}
          <code className="px-1.5 py-0.5 rounded bg-muted font-mono text-sm">@oxog/codeshine/languages</code>, together
          with <code className="px-1.5 py-0.5 rounded bg-muted font-mono text-sm">allLanguages</code>.
        </p>
        {LANGUAGE_TIERS.map((tier) => (
          <div key={tier.name} className="space-y-2">
            <h3 className="text-lg font-medium">
              {tier.name} <span className="text-sm text-muted-foreground">({tier.languages.length})</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              {tier.languages.map((lang) => (
                <span
                  key={lang.name}
                  title={lang.aliases?.length ? `Aliases: ${lang.aliases.join(', ')}` : undefined}
                  className="px-2.5 py-1 rounded-md bg-muted text-sm font-mono"
                >
                  {lang.name}
                </span>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Language Aliases</h2>
        <p className="text-muted-foreground">
          Many languages have aliases for convenience. No alias belongs to two languages, and a
          language&apos;s own name always wins over another language&apos;s alias:{' '}
          <code className="px-1.5 py-0.5 rounded bg-muted font-mono text-sm">zsh</code> resolves to
          bash only until the zsh definition is registered.
        </p>
        <CodeBlock
          code={`import { highlight } from '@oxog/codeshine';

// These are equivalent
highlight(code, { language: 'javascript' });
highlight(code, { language: 'js' });

highlight(code, { language: 'typescript' });
highlight(code, { language: 'ts' });

// (after registerLanguage(python))
highlight(code, { language: 'python' });
highlight(code, { language: 'py' });`}
          language="javascript"
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Auto Detection</h2>
        <p className="text-muted-foreground">
          Let Codeshine detect the language automatically:
        </p>
        <CodeBlock
          code={`import { detectLanguage, highlight } from '@oxog/codeshine';

const code = \`
def hello():
    print("Hello!")
\`;

// Detect language
const result = detectLanguage(code);
console.log(result);
// { language: 'python', confidence: 0.95 }

// Or use autoDetect (the detected language must be registered,
// otherwise the code renders as plain text)
const html = highlight(code, { autoDetect: true });`}
          language="javascript"
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Custom Languages</h2>
        <p className="text-muted-foreground">
          Register your own language definitions:
        </p>
        <CodeBlock
          code={`import { defineLang, registerLanguage, highlight } from '@oxog/codeshine';

// Patterns are regular expressions (a /g or /y flag makes no difference)
const myLang = defineLang({
  name: 'my-lang',
  aliases: ['ml'],
  patterns: [
    { pattern: /\\b(if|else|while|for)\\b/, type: 'keyword' },
    { pattern: /"[^"]*"/, type: 'string' },
    { pattern: /\\b\\d+\\b/, type: 'number' },
  ],
  comments: {
    line: '//',
    block: { start: '/*', end: '*/' },
  },
});

registerLanguage(myLang);

// Now use it
highlight(code, { language: 'my-lang' });`}
          language="typescript"
          title="custom-language.ts"
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Get Language Info</h2>
        <CodeBlock
          code={`import { getLanguage, getLanguageNames, hasLanguage } from '@oxog/codeshine';

// These read the registry: the Tier 1 languages are in it from the start,
// every other language after registerLanguage()
const supported = hasLanguage('typescript'); // true
const lang = getLanguage('ts');              // the typescript definition
const names = getLanguageNames();
// ['javascript', 'typescript', 'jsx', 'tsx', 'html', 'css', 'json', 'markdown']`}
          language="javascript"
        />
      </section>
    </div>
  );
}
