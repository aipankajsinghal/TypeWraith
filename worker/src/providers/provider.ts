import type { Env } from '../env';

export interface AiStreamRequest {
  requestId: string;
  directive: string;
  instruction: string;
  text: string;
  context?: string;
  type: 'replace' | 'insert';
  words?: number;
}

export interface ProviderContext {
  env: Env;
  model: string;
}

export interface AiProvider {
  name: string;
  stream(request: AiStreamRequest, context: ProviderContext): AsyncIterable<string>;
}
