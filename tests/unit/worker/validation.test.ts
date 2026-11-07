import { describe, expect, it } from 'vitest';
import worker from '../../../worker/src/index';
import type { Env } from '../../../worker/src/env';

const call = (body: unknown): Promise<Response> =>
  (
    worker as unknown as {
      fetch: (request: Request, env: Env) => Promise<Response>;
    }
  ).fetch(
    new Request('https://typewraith.test/v1/ai/stream', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    { AI_PROVIDER: 'mock', AI_MODEL: 'mock' } as Env,
  );

describe('worker validation (NFR-005)', () => {
  it('names a missing instruction and a missing text separately', async () => {
    const noInstruction = await call({ text: 'hello' });
    expect(noInstruction.status).toBe(400);
    const noInstructionBody = (await noInstruction.json()) as {
      error: { message: string };
    };
    expect(noInstructionBody.error.message).toBe('instruction is required.');

    const noText = await call({ instruction: 'tighten' });
    expect(noText.status).toBe(400);
    const noTextBody = (await noText.json()) as { error: { message: string } };
    expect(noTextBody.error.message).toBe('text is required.');
  });

  it('reports the actual length limit instead of a missing field', async () => {
    const response = await call({
      instruction: 'tighten',
      text: 'x'.repeat(8_001),
      type: 'replace',
    });
    expect(response.status).toBe(400);
    const body = (await response.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error.code).toBe('text_too_long');
    expect(body.error.message).toContain('8,000');
  });

  it('still accepts a valid mock request', async () => {
    const response = await call({
      instruction: 'tighten',
      text: 'A short paragraph.',
      type: 'replace',
    });
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('event: done');
  });
});
