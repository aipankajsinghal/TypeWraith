/// <reference types="@cloudflare/workers-types" />

export interface Env {
  AI?: {
    run(model: string, input: unknown): Promise<unknown>;
  };
  RATE_LIMIT?: KVNamespace;
  AI_PROVIDER?: string;
  AI_MODEL?: string;
  ALLOWED_ORIGINS?: string;
}
