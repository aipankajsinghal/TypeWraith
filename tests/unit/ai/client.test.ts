import { describe, expect, it } from 'vitest';
import { streamAi } from '../../../src/ai/client';

const REQUEST = {
  directive: 'ai',
  instruction: 'tighten',
  text: 'old text',
  type: 'replace' as const,
};

function sseResponse(body: string): Response {
  return new Response(body, {
    status: 200,
    headers: { 'content-type': 'text/event-stream' },
  });
}

describe('streamAi', () => {
  it('streams deltas and stops on done', async () => {
    const body =
      'event: meta\ndata: {"requestId":"r","model":"m"}\n\n' +
      'event: delta\ndata: {"text":"Hello"}\n\n' +
      'event: delta\ndata: {"text":" world"}\n\n' +
      'event: done\ndata: {"finishReason":"stop"}\n\n';

    const deltas: string[] = [];
    await streamAi(REQUEST, {
      endpoint: 'http://test',
      fetchImpl: (async () => sseResponse(body)) as typeof fetch,
      onDelta: (text) => deltas.push(text),
    });

    expect(deltas).toEqual(['Hello', ' world']);
  });

  it('throws the server error message on a non-ok response', async () => {
    const fetchImpl = (async () =>
      new Response(JSON.stringify({ error: { message: 'nope' } }), {
        status: 503,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;

    await expect(
      streamAi(REQUEST, { endpoint: 'http://test', fetchImpl, onDelta: () => {} }),
    ).rejects.toThrow('nope');
  });

  it('throws on an SSE error event', async () => {
    const body = 'event: error\ndata: {"message":"provider down"}\n\n';
    await expect(
      streamAi(REQUEST, {
        endpoint: 'http://test',
        fetchImpl: (async () => sseResponse(body)) as typeof fetch,
        onDelta: () => {},
      }),
    ).rejects.toThrow('provider down');
  });

  it('rejects a stream that ends without a done event', async () => {
    const body = 'event: delta\ndata: {"text":"Half an ans"}\n\n';
    await expect(
      streamAi(REQUEST, {
        endpoint: 'http://test',
        fetchImpl: (async () => sseResponse(body)) as typeof fetch,
        onDelta: () => {},
      }),
    ).rejects.toThrow('ended before it finished');
  });
});
