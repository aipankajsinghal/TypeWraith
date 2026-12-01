import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import worker from '../../../worker/src/index';
import { InferenceBudget } from '../../../worker/src/inference-budget';

function budget(limit: string) {
  const database = new DatabaseSync(':memory:');
  const sql = {
    exec(query: string, ...params: (string | number)[]) {
      const statement = database.prepare(query);
      if (query.startsWith('SELECT')) return { toArray: () => statement.all(...params) };
      statement.run(...params);
      return { toArray: () => [] };
    },
  };
  const storage = {
    sql,
    transactionSync<T>(callback: () => T): T {
      database.exec('BEGIN');
      try {
        const result = callback();
        database.exec('COMMIT');
        return result;
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    },
  };
  const object = new InferenceBudget({ storage } as never, { AI_DAILY_REQUEST_LIMIT: limit });
  const fetch = (url: string, init?: RequestInit) => object.fetch(new Request(url, init));
  return { getByName: () => ({ fetch }) } as never;
}

function request(identity = 'test-client') {
  return new Request('https://test.invalid/v1/ai/stream', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': identity },
    body: JSON.stringify({ instruction: 'tighten', text: 'Example paragraph' }),
  });
}

describe('inference admission and provider completion', () => {
  it('enforces one durable daily cutoff across concurrent clients (TW-05)', async () => {
    const run = vi.fn(async () => new Response('data: {"response":"OK"}\n\ndata: [DONE]\n\n').body);
    const env = { AI: { run }, AI_DAILY_REQUEST_LIMIT: '2', INFERENCE_BUDGET: budget('2') };
    const responses = await Promise.all(
      ['a', 'b', 'c', 'd'].map((identity) => worker.fetch(request(identity), env)),
    );
    expect(responses.map((response) => response.status).sort()).toEqual([200, 200, 429, 429]);
    await Promise.all(responses.map((response) => response.text()));
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('fails closed when disabled, unbound, or unavailable (TW-05)', async () => {
    const run = vi.fn();
    const broken = {
      getByName: () => {
        throw new Error('budget unavailable');
      },
    } as never;
    for (const [limit, binding] of [
      ['0', budget('0')],
      ['10', undefined],
      ['10', broken],
    ] as const) {
      const response = await worker.fetch(request(), {
        AI: { run },
        AI_DAILY_REQUEST_LIMIT: limit,
        INFERENCE_BUDGET: binding,
      });
      expect(response.status).toBe(503);
    }
    expect(run).not.toHaveBeenCalled();
  });

  it.each([
    ['data: [DO', 'NE]\n\n', true],
    ['', '', false],
    ['event: error\n', 'data: {"error":"failed"}\n\n', false],
    ['data: {"finish_reason":"length"}\n', 'data: [DONE]\n\n', false],
  ])(
    'distinguishes terminal success from provider failure (TW-04)',
    async (first, second, completed) => {
      const chunks = ['data: {"response":"partial"}\n\n', first, second];
      const run = vi.fn(
        async () =>
          new ReadableStream<Uint8Array>({
            start(controller) {
              chunks.forEach((chunk) => controller.enqueue(new TextEncoder().encode(chunk)));
              controller.close();
            },
          }),
      );
      const response = await worker.fetch(request(), {
        AI: { run },
        AI_DAILY_REQUEST_LIMIT: '2',
        INFERENCE_BUDGET: budget('2'),
      });
      const body = await response.text();
      expect(body).toContain('event: delta');
      expect(body.includes('event: done')).toBe(completed);
      expect(body.includes('event: error')).toBe(!completed);
      expect(run).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ max_tokens: 1024 }),
      );
    },
  );
});
