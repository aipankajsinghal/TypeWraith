import type { Env } from './env';
import { dailyLimit } from './inference-budget';
export { InferenceBudget } from './inference-budget';
import type { AiProvider, AiStreamRequest } from './providers/provider';
import { mockProvider } from './providers/mock';
import { workersAiProvider } from './providers/workers-ai';
import { encodeSse, sseResponse } from './sse';

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8' };
const MAX_BODY_BYTES = 96 * 1024;
// The client windows `.ghost` context to ~1,500 words, which is ~9,000 characters
// of English. This limit leaves room for long words without admitting whole books.
const MAX_TEXT_CHARS = 12_000;
const MAX_INSTRUCTION_CHARS = 500;
const MAX_WORDS = 2_000;
const DEFAULT_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

interface AiBody {
  directive?: unknown;
  instruction?: unknown;
  text?: unknown;
  context?: unknown;
  type?: unknown;
  words?: unknown;
}

function allowedOrigins(env: Env): string[] {
  return (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function corsFor(request: Request, env: Env): Record<string, string> | null {
  const origin = request.headers.get('Origin');
  if (!origin) return {};
  const sameOrigin = origin === new URL(request.url).origin;
  if (!sameOrigin && !allowedOrigins(env).includes(origin)) return null;
  return { 'access-control-allow-origin': origin, vary: 'Origin' };
}

function json(body: unknown, status: number, cors: Record<string, string>): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...cors } });
}

function selectProvider(env: Env): AiProvider {
  return env.AI_PROVIDER === 'mock' ? mockProvider : workersAiProvider;
}

function isText(value: unknown, max = MAX_TEXT_CHARS): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= max;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const cors = corsFor(request, env);
    if (!cors) {
      return json({ error: { code: 'origin_rejected', message: 'Origin not allowed.' } }, 403, {});
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          ...cors,
          'access-control-allow-methods': 'GET, POST, OPTIONS',
          'access-control-allow-headers': 'content-type',
          'access-control-max-age': '86400',
        },
      });
    }

    if (url.pathname === '/v1/health' && request.method === 'GET') {
      return json(
        {
          ok: true,
          service: 'typewraith',
          provider: selectProvider(env).name,
          model: env.AI_MODEL ?? DEFAULT_MODEL,
        },
        200,
        cors,
      );
    }

    if (url.pathname !== '/v1/ai/stream' || request.method !== 'POST') {
      return json({ error: { code: 'not_found', message: 'Unknown API route.' } }, 404, cors);
    }

    const declaredLength = Number(request.headers.get('content-length') ?? '0');
    if (declaredLength > MAX_BODY_BYTES) {
      return json(
        { error: { code: 'payload_too_large', message: 'Request body too large.' } },
        413,
        cors,
      );
    }

    let body: AiBody;
    try {
      const raw = await request.text();
      if (raw.length > MAX_BODY_BYTES) {
        return json(
          { error: { code: 'payload_too_large', message: 'Request body too large.' } },
          413,
          cors,
        );
      }
      const parsed: unknown = JSON.parse(raw);
      // `JSON.parse('null')` succeeds, so the shape must be checked before use.
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return json(
          { error: { code: 'invalid_json', message: 'Body must be a JSON object.' } },
          400,
          cors,
        );
      }
      body = parsed as AiBody;
    } catch {
      return json({ error: { code: 'invalid_json', message: 'Body must be JSON.' } }, 400, cors);
    }

    if (typeof body.instruction !== 'string' || body.instruction.trim() === '') {
      return json(
        { error: { code: 'invalid_request', message: 'instruction is required.' } },
        400,
        cors,
      );
    }
    if (body.instruction.length > MAX_INSTRUCTION_CHARS) {
      return json(
        {
          error: {
            code: 'instruction_too_long',
            message: `The instruction is ${body.instruction.length} characters; the limit is ${MAX_INSTRUCTION_CHARS}.`,
          },
        },
        400,
        cors,
      );
    }
    if (typeof body.text !== 'string' || body.text.trim() === '') {
      return json({ error: { code: 'invalid_request', message: 'text is required.' } }, 400, cors);
    }
    if (body.text.length > MAX_TEXT_CHARS) {
      return json(
        {
          error: {
            code: 'text_too_long',
            message: `The target text is ${body.text.length} characters; the limit is ${MAX_TEXT_CHARS.toLocaleString('en-US')}.`,
          },
        },
        400,
        cors,
      );
    }

    const provider = selectProvider(env);
    if (provider.name === 'workers-ai' && !env.AI) {
      return json(
        {
          error: { code: 'provider_unavailable', message: 'Workers AI binding is not configured.' },
        },
        503,
        cors,
      );
    }

    if (provider.name === 'workers-ai') {
      try {
        if (!env.INFERENCE_BUDGET || dailyLimit(env) === 0) throw new Error('Budget disabled');
        const budget = env.INFERENCE_BUDGET.getByName('global');
        const reserved = await budget.fetch('https://budget.internal/reserve', {
          method: 'POST',
          headers: { 'client-identity': request.headers.get('CF-Connecting-IP') ?? 'unknown' },
        });
        if (reserved.status === 429) {
          const retry = reserved.headers.get('retry-after');
          return json(
            {
              error: {
                code: 'rate_limited',
                message: 'The AI usage limit has been reached. Try again later.',
              },
            },
            429,
            retry ? { ...cors, 'retry-after': retry } : cors,
          );
        }
        if (reserved.status !== 204) throw new Error('Budget reservation failed');
      } catch {
        return json(
          {
            error: {
              code: 'ai_unavailable',
              message: 'AI is unavailable. You can still edit and save.',
            },
          },
          503,
          cors,
        );
      }
    }

    const model = env.AI_MODEL ?? DEFAULT_MODEL;
    const requestId = crypto.randomUUID();
    const streamRequest: AiStreamRequest = {
      requestId,
      directive: typeof body.directive === 'string' ? body.directive : 'ai',
      instruction: body.instruction,
      text: body.text,
      context: isText(body.context) ? body.context : undefined,
      type: body.type === 'insert' ? 'insert' : 'replace',
      words:
        typeof body.words === 'number' && Number.isFinite(body.words)
          ? Math.max(1, Math.min(MAX_WORDS, Math.floor(body.words)))
          : undefined,
    };

    async function* events(): AsyncIterable<string> {
      yield ': ping\n\n';
      yield encodeSse('meta', { requestId, model, provider: provider.name });
      try {
        for await (const delta of provider.stream(streamRequest, { env, model })) {
          yield encodeSse('delta', { text: delta });
        }
        yield encodeSse('done', { finishReason: 'stop' });
      } catch {
        yield encodeSse('error', {
          code: 'provider_error',
          message: 'The AI provider failed. Try again.',
        });
      }
    }

    return sseResponse(events(), cors);
  },
} satisfies ExportedHandler<Env>;
