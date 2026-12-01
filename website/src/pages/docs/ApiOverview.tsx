import { CodeBlock } from '@/components/code/CodeBlock';

const CORE_FUNCTIONS = [
  {
    name: 'highlight',
    signature: 'highlight(code: string, options?: HighlightOptions): string',
    description: 'Highlights code and returns an HTML string. Tier 1 languages and all built-in themes are registered on the first call.',
    example: `import { highlight } from '@oxog/codeshine';

const html = highlight(\`const x = 42;\`, {
  language: 'javascript',
  theme: 'github-dark',
  lineNumbers: true,
});`,
  },
  {
    name: 'highlightAsync',
    signature: 'highlightAsync(code: string, options?: HighlightOptions): Promise<string>',
    description: 'The same result as highlight, returned as a promise. It still runs on the calling thread.',
    example: `import { highlightAsync } from '@oxog/codeshine';

const html = await highlightAsync(code, { language: 'typescript' });`,
  },
  {
    name: 'tokenize',
    signature: 'tokenize(code: string, language: LanguageDefinition, resolveLanguage?: LanguageResolver): Token[]',
    description: 'Returns the tokens without rendering HTML. Takes a language definition, not a name.',
    example: `import { tokenize } from '@oxog/codeshine';
import { javascript } from '@oxog/codeshine/languages';

const tokens = tokenize('const x = 42;', javascript);
// [{ type: 'keyword', value: 'const', start: 0, end: 5, line: 1 }, ...]`,
  },
  {
    name: 'detectLanguage',
    signature: 'detectLanguage(code: string): DetectionResult',
    description: 'Guesses the language of the given code. Returns { language: \'text\', confidence: 0 } when nothing matches.',
    example: `import { detectLanguage } from '@oxog/codeshine';

const result = detectLanguage('def hello(): pass');
// { language: 'python', confidence: 0.95 }`,
  },
  {
    name: 'Codeshine',
    signature: 'new Codeshine(options?: CodeshineOptions)',
    description: 'An instance with its own default theme, default language, languages, themes and plugins.',
    example: `import { Codeshine } from '@oxog/codeshine';
import { python } from '@oxog/codeshine/languages';

const codeshine = new Codeshine({
  theme: 'github-dark',
  defaultLanguage: 'python',
  languages: [python],
});

const html = codeshine.highlight('print("hi")');
codeshine.setTheme('monokai').setLanguage('javascript');`,
  },
];

const STREAMING_API = [
  {
    name: 'highlightStream',
    signature: 'highlightStream(code: string, options?: StreamOptions): AsyncGenerator<string>',
    description: 'Highlights a large document in chunks of chunkSize lines and yields the HTML of each chunk. A chunk never ends inside a multi-line comment or string.',
    example: `import { highlightStream } from '@oxog/codeshine';

for await (const chunk of highlightStream(largeCode, {
  language: 'javascript',
  theme: 'github-dark',
  chunkSize: 50,
})) {
  container.innerHTML += chunk;
}`,
  },
  {
    name: 'highlightWithProgress',
    signature: 'highlightWithProgress(code: string, options?: StreamOptions): Promise<string>',
    description: 'Streams the document and resolves with the joined HTML; onChunk receives each chunk and the progress in percent.',
    example: `import { highlightWithProgress } from '@oxog/codeshine';

const html = await highlightWithProgress(largeCode, {
  language: 'javascript',
  onChunk: (chunkHtml, progress) => console.log(\`\${progress}%\`),
});`,
  },
  {
    name: 'createStreamingHighlighter',
    signature: 'createStreamingHighlighter(options?: StreamOptions)',
    description: 'A streaming highlighter that can be paused, resumed and aborted.',
    example: `import { createStreamingHighlighter } from '@oxog/codeshine';

const streamer = createStreamingHighlighter({ language: 'javascript', chunkSize: 100 });

for await (const chunk of streamer.highlight(largeCode)) {
  container.innerHTML += chunk;
}
// streamer.pause(), streamer.resume(), streamer.abort()`,
  },
];

const REACT_API = [
  {
    name: 'CodeBlock',
    signature: '<CodeBlock code={string} language={string} ... />',
    description: 'React component that renders highlighted code. It takes the highlight options as props, plus onCopy, onLineClick, className and style.',
    example: `import { CodeBlock } from '@oxog/codeshine/react';

function App() {
  return (
    <CodeBlock
      code="const x = 42;"
      language="javascript"
      theme="github-dark"
      lineNumbers
      highlightLines={[1]}
      copyButton
    />
  );
}`,
  },
  {
    name: 'useHighlight',
    signature: 'useHighlight(code: string, options?: UseHighlightOptions): { html, tokens, loading }',
    description: 'Hook that returns the highlighted HTML and the tokens.',
    example: `import { useHighlight } from '@oxog/codeshine/react';

function Snippet({ code }: { code: string }) {
  const { html } = useHighlight(code, { language: 'js', theme: 'github-dark' });

  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}`,
  },
  {
    name: 'ThemeProvider / useTheme',
    signature: '<ThemeProvider theme={string | Theme}>',
    description: 'Provides a theme to its children; useTheme() returns { theme, setTheme, themes, cssVars }. Pass Theme objects: theme names resolve only after the first highlight() call has registered the built-in themes. useCopy() is also exported.',
    example: `import { allThemes, githubDark } from '@oxog/codeshine';
import { ThemeProvider, useTheme } from '@oxog/codeshine/react';

function ThemePicker() {
  const { theme, setTheme } = useTheme();

  return (
    <select
      value={theme.name}
      onChange={(e) => setTheme(allThemes.find((t) => t.name === e.target.value) ?? githubDark)}
    >
      {allThemes.map((t) => <option key={t.name}>{t.name}</option>)}
    </select>
  );
}

function App() {
  return (
    <ThemeProvider theme={githubDark}>
      <ThemePicker />
    </ThemeProvider>
  );
}`,
  },
];

export function ApiOverview() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-4">API Reference</h1>
        <p className="text-lg text-muted-foreground">
          The main exports of @oxog/codeshine 1.1.0 and @oxog/codeshine/react.
        </p>
      </div>

      <section className="space-y-6">
        <h2 className="text-2xl font-semibold">Core Functions</h2>
        {CORE_FUNCTIONS.map((fn) => (
          <div key={fn.name} className="space-y-3 border rounded-lg p-4">
            <div>
              <h3 className="text-xl font-semibold font-mono">{fn.name}</h3>
              <code className="text-sm text-muted-foreground">{fn.signature}</code>
            </div>
            <p className="text-muted-foreground">{fn.description}</p>
            <CodeBlock code={fn.example} language="typescript" />
          </div>
        ))}
      </section>

      <section className="space-y-6">
        <h2 className="text-2xl font-semibold">Streaming API</h2>
        {STREAMING_API.map((fn) => (
          <div key={fn.name} className="space-y-3 border rounded-lg p-4">
            <div>
              <h3 className="text-xl font-semibold font-mono">{fn.name}</h3>
              <code className="text-sm text-muted-foreground">{fn.signature}</code>
            </div>
            <p className="text-muted-foreground">{fn.description}</p>
            <CodeBlock code={fn.example} language="typescript" />
          </div>
        ))}
      </section>

      <section className="space-y-6">
        <h2 className="text-2xl font-semibold">React Components</h2>
        {REACT_API.map((fn) => (
          <div key={fn.name} className="space-y-3 border rounded-lg p-4">
            <div>
              <h3 className="text-xl font-semibold font-mono">{fn.name}</h3>
              <code className="text-sm text-muted-foreground">{fn.signature}</code>
            </div>
            <p className="text-muted-foreground">{fn.description}</p>
            <CodeBlock code={fn.example} language="tsx" />
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">HighlightOptions</h2>
        <CodeBlock
          code={`interface HighlightOptions {
  // Language
  language?: string;               // name or alias of a registered language
  autoDetect?: boolean;            // detect the language when none is given

  // Theme: a registered theme name or a Theme object (default: 'github-dark')
  theme?: string | Theme;

  // Line features
  lineNumbers?: boolean;
  startLine?: number;
  highlightLines?: LineRange[] | string;   // e.g. [1, '3-5'] or '1,3-5'
  focusLines?: LineRange[] | string;       // dims every other line
  diffLines?: DiffLines;                   // { added, removed, modified }

  // Word features
  highlightWords?: string[];
  highlightRanges?: HighlightRange[];

  // UI features
  showLanguageBadge?: boolean;
  copyButton?: boolean;
  filename?: string;
  wrapLines?: boolean;
  maxHeight?: string;
  collapsible?: boolean;
  defaultCollapsed?: boolean;

  // Advanced
  tabSize?: number;
  transformers?: Transformer[];
}`}
          language="typescript"
          title="types.ts"
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Token Types</h2>
        <CodeBlock
          code={`type TokenType =
  | 'keyword' | 'string' | 'number' | 'comment' | 'operator'
  | 'punctuation' | 'function' | 'variable' | 'class' | 'type'
  | 'constant' | 'property' | 'attribute' | 'tag' | 'regexp'
  | 'escape' | 'interpolation' | 'meta' | 'invalid' | 'plain'
  | 'decorator' | 'symbol' | 'label' | 'macro' | 'default' | 'builtin';`}
          language="typescript"
        />
      </section>
    </div>
  );
}
