/**
 * Plugin types for Codeshine
 */

import type { CodeshinePlugin, LineData, Token, Transformer } from '../core/types.js';

export type {
  CodeshinePlugin,
  Transformer,
  LineData,
  Token,
  HighlightOptions,
  CodeshineInstance,
} from '../core/types.js';

/**
 * Plugin registry interface
 */
export interface PluginRegistry {
  register(plugin: CodeshinePlugin): void;
  get(name: string): CodeshinePlugin | undefined;
  has(name: string): boolean;
  getAll(): CodeshinePlugin[];
  getNames(): string[];
}

/**
 * Transformer pipeline interface
 */
export interface TransformerPipeline {
  add(transformer: Transformer): void;
  remove(name: string): boolean;
  runPre(code: string): string;
  runToken(
    token: Token
  ): Token | Token[] | null;
  runTokens(tokens: Token[]): Token[];
  runLine(line: LineData): LineData;
  runPost(html: string): string;
}
