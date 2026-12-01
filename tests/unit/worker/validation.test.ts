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
      text: 'x'.repeat(12_001),
      type: 'replace',
    });
    expect(response.status).toBe(400);
    const body = (await response.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error.code).toBe('text_too_long');
    expect(body.error.message).toContain('12,000');
  });

  it('accepts a full 1,500-word ghost context (A-001)', async () => {
    const context = 'word '.repeat(1_500).trim();
    const response = await call({
      directive: 'ghost',
      instruction: 'continue',
      text: context,
      context,
      type: 'insert',
      words: 200,
    });
    expect(response.status).toBe(200);
    await response.text();
  });

  it('clamps an absurd word count instead of trusting it (I-02)', async () => {
    const response = await call({
      directive: 'ghost',
      instruction: 'continue',
      text: 'body',
      type: 'insert',
      words: 1e12,
    });
    expect(response.status).toBe(200);
    await response.text();
  });

  it('rejects a non-object JSON body instead of throwing (A-006)', async () => {
    for (const body of ['null', '[]', '"x"', '7']) {
      const response = await (
        worker as unknown as {
          fetch: (request: Request, env: Env) => Promise<Response>;
        }
      ).fetch(
        new Request('https://typewraith.test/v1/ai/stream', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
        }),
        { AI_PROVIDER: 'mock', AI_MODEL: 'mock' } as Env,
      );
      expect(response.status, body).toBe(400);
    }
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
