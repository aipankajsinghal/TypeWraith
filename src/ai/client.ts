import { SseParser } from './sse';
import type { AiRequest } from './types';

export interface StreamAiOptions {
  onDelta: (text: string) => void;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
  endpoint?: string;
}

function defaultEndpoint(): string {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  const base = env?.['VITE_AI_GATEWAY_URL'] ?? '';
  return `${base.replace(/\/$/, '')}/v1/ai/stream`;
}

export async function streamAi(request: AiRequest, options: StreamAiOptions): Promise<void> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const response = await fetchImpl(options.endpoint ?? defaultEndpoint(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(request),
    signal: options.signal,
  });

  if (!response.ok) {
    let message = `AI request failed (${response.status})`;
    try {
      const body = (await response.json()) as { error?: { message?: string } };
      if (body.error?.message) message = body.error.message;
    } catch {
      // Keep the status message.
    }
    throw new Error(message);
  }

  if (!response.body) {
    throw new Error('AI response had no body');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const parser = new SseParser();

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    for (const event of parser.push(chunk)) {
      if (event.event === 'delta') {
        const data = JSON.parse(event.data) as { text?: string };
        if (typeof data.text === 'string') options.onDelta(data.text);
      } else if (event.event === 'done') {
        return;
      } else if (event.event === 'error') {
        const data = JSON.parse(event.data) as { message?: string };
        throw new Error(data.message ?? 'AI provider error');
      }
    }
  }

  // A dropped connection looks like a normal end of stream; never treat a
  // truncated answer as a complete suggestion.
  throw new Error('The AI stream ended before it finished.');
}
