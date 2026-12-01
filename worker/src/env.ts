/// <reference types="@cloudflare/workers-types" />

export interface Env {
  AI?: {
    run(model: string, input: unknown): Promise<unknown>;
  };
  INFERENCE_BUDGET?: DurableObjectNamespace;
  AI_DAILY_REQUEST_LIMIT?: string;
  AI_PROVIDER?: string;
  AI_MODEL?: string;
  ALLOWED_ORIGINS?: string;
}
