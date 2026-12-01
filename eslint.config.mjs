import reactHooks from 'eslint-plugin-react-hooks';
import { oxogConfig } from './eslint.base.mjs';

export default [
  ...oxogConfig({
    browser: true,
    // Not built or published (excluded from tsconfig.json)
    ignores: ['src/renderers/vue/**', 'src/renderers/svelte/**'],
  }),
  {
    // The classic hooks rules (rules-of-hooks, exhaustive-deps) for the React renderer
    files: ['**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    // Language grammars escape regex punctuation uniformly (e.g. `[\/\-]`); removing
    // the redundant escapes from ~100 hand-written patterns adds risk and no value
    files: ['src/languages/**/*.ts'],
    rules: { 'no-useless-escape': 'off' },
  },
];
