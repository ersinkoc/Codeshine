import { useState } from 'react';
import { CodeBlock } from '@/components/code/CodeBlock';

const EXAMPLES = [
  {
    id: 'basic',
    title: 'Basic Highlighting',
    description: 'Highlight a string of code and insert the returned HTML.',
    code: `import { highlight } from '@oxog/codeshine';

const code = \`function greet(name) {
  return \\\`Hello, \\\${name}!\\\`;
}\`;

const html = highlight(code, {
  language: 'javascript',
  lineNumbers: true,
});

const output = document.getElementById('output');
if (output) output.innerHTML = html;`,
    language: 'javascript',
  },
  {
    id: 'themes',
    title: 'Using Themes',
    description: 'Apply different themes to your code blocks.',
    code: `import { highlight, themes } from '@oxog/codeshine';

// Available themes
const darkThemes = [
  themes.githubDark,
  themes.dracula,
  themes.oneDark,
  themes.tokyoNight,
];

const lightThemes = [
  themes.githubLight,
  themes.oneLight,
];

// Apply a theme
const html = highlight(code, {
  language: 'typescript',
  theme: themes.dracula,
});`,
    language: 'typescript',
  },
  {
    id: 'line-highlight',
    title: 'Line Highlighting',
    description: 'Highlight specific lines to draw attention.',
    code: `import { highlight } from '@oxog/codeshine';

const code = \`function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

console.log(fibonacci(10));\`;

const html = highlight(code, {
  language: 'javascript',
  lineNumbers: true,
  highlightLines: [2, 3], // Highlight the recursive case
});`,
    language: 'javascript',
    highlightLines: [4, 5],
  },
  {
    id: 'diff',
    title: 'Diff Highlighting',
    description: 'Show added and removed lines in code diffs.',
    code: `function greet(name) {
  console.log('Deprecated');
  return \`Hello, \${name}!\`;
  return \`Welcome, \${name}!\`;
}`,
    language: 'javascript',
    diffLines: { removed: [2], added: [4] },
  },
  {
    id: 'react',
    title: 'React Component',
    description: 'Use the React component for easy integration.',
    code: `import { CodeBlock } from '@oxog/codeshine/react';
import { themes } from '@oxog/codeshine';

function Documentation() {
  const code = \`const greeting = "Hello, World!";\`;

  return (
    <article>
      <h1>Getting Started</h1>
      <CodeBlock
        code={code}
        language="javascript"
        theme={themes.githubDark}
        lineNumbers
        highlightLines={[1]}
      />
    </article>
  );
}`,
    language: 'tsx',
  },
  {
    id: 'streaming',
    title: 'Streaming Highlight',
    description: 'Highlight a large file in chunks and append each chunk as it is ready.',
    code: `import { highlightStream } from '@oxog/codeshine';

async function streamCode(output: HTMLElement) {
  const response = await fetch('/api/large-file.ts');
  const code = await response.text();

  // Yields the HTML of 50 lines at a time
  for await (const chunk of highlightStream(code, {
    language: 'typescript',
    theme: 'github-dark',
    chunkSize: 50,
  })) {
    output.innerHTML += chunk;
  }
}`,
    language: 'typescript',
  },
  {
    id: 'detection',
    title: 'Language Detection',
    description: 'Automatically detect the programming language.',
    code: `import { detectLanguage, highlight, registerLanguage } from '@oxog/codeshine';
import { python } from '@oxog/codeshine/languages';

registerLanguage(python);

const unknownCode = \`
def greet(name):
    print(f"Hello, {name}!")

greet("World")
\`;

const detection = detectLanguage(unknownCode);
console.log(detection);
// { language: 'python', confidence: 0.8333333333333334 }

const html = highlight(unknownCode, {
  language: detection.language,
  lineNumbers: true,
});`,
    language: 'typescript',
  },
  {
    id: 'custom-lang',
    title: 'Custom Language',
    description: 'Define and register your own language.',
    code: `import { defineLang, registerLanguage, highlight } from '@oxog/codeshine';

// Define a custom DSL (patterns without the /g flag)
const myDSL = defineLang({
  name: 'my-dsl',
  aliases: ['dsl'],
  patterns: [
    { pattern: /\\b(rule|when|then|end)\\b/, type: 'keyword' },
    { pattern: /\\b(true|false|null)\\b/, type: 'constant' },
    { pattern: /"[^"]*"/, type: 'string' },
    { pattern: /\\b\\d+\\b/, type: 'number' },
    { pattern: /#.*/, type: 'comment' },
    { pattern: /\\$[a-zA-Z_][a-zA-Z0-9_]*/, type: 'variable' },
  ],
});

registerLanguage(myDSL);

const code = \`# Business rule
rule "discount"
when
  $customer.tier == "gold"
  $order.total > 100
then
  $order.discount = 0.15
end\`;

const html = highlight(code, { language: 'my-dsl' });`,
    language: 'typescript',
  },
];

export function Examples() {
  const [activeExample, setActiveExample] = useState(EXAMPLES[0].id);
  const currentExample = EXAMPLES.find((e) => e.id === activeExample)!;

  return (
    <div className="container py-12">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-4">Examples</h1>
          <p className="text-lg text-muted-foreground">
            Explore common use cases and patterns with @oxog/codeshine.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          <nav className="lg:w-64 shrink-0">
            <ul className="space-y-1">
              {EXAMPLES.map((example) => (
                <li key={example.id}>
                  <button
                    onClick={() => setActiveExample(example.id)}
                    className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                      activeExample === example.id
                        ? 'bg-primary text-primary-foreground'
                        : 'hover:bg-muted text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {example.title}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex-1 min-w-0">
            <div className="space-y-4">
              <div>
                <h2 className="text-2xl font-semibold mb-2">{currentExample.title}</h2>
                <p className="text-muted-foreground">{currentExample.description}</p>
              </div>
              <CodeBlock
                code={currentExample.code}
                language={currentExample.language}
                showLineNumbers
                highlightLines={(currentExample as { highlightLines?: number[] }).highlightLines}
                diffLines={(currentExample as { diffLines?: { added?: number[]; removed?: number[] } }).diffLines}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
