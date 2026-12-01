import { defineConfig } from 'tsup';

export default defineConfig({
  // Every module under src/languages is an entry point: the `./languages/*` exports pattern
  // serves them (`@oxog/codeshine/languages/tier2/python`, `.../languages/registry`, ...).
  entry: [
    'src/index.ts',
    'src/renderers/react/index.ts',
    'src/themes/index.ts',
    'src/plugins/transformer.ts',
    'src/languages/**/*.ts',
  ],
  format: ['esm', 'cjs'],
  dts: true,
  // Shared chunks: every entry point uses the same registries and classes
  // (a language registered through one subpath is visible to highlight()).
  splitting: true,
  sourcemap: true,
  clean: true,
  minify: false,
  keepNames: true,
  target: 'es2022',
  external: ['react', 'react-dom'],
});
