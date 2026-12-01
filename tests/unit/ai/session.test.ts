import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AiSession, AI_IDLE_TIMEOUT_MS, type AiSessionState } from '../../../src/ai/session';
import type { streamAi } from '../../../src/ai/client';

type AiSessionStream = typeof streamAi;

interface Harness {
  session: AiSession;
  states: AiSessionState[];
  ghosts: ({ from: number; to: number; text: string; type: 'replace' | 'insert' } | null)[];
  changes: { from: number; to: number; insert: string }[];
  carets: number[];
}

function harness(options: { stream?: AiSessionStream } = {}): Harness {
  const states: AiSessionState[] = [];
  const ghosts: Harness['ghosts'] = [];
  const changes: Harness['changes'] = [];
  const carets: number[] = [];
  let text = 'Hello world';

  const session = new AiSession({
    docText: () => text,
    docVersion: () => 1,
    setGhost: (decoration) => ghosts.push(decoration),
    applyChange: (change, caret) => {
      changes.push(change);
      carets.push(caret);
      text = text.slice(0, change.from) + change.insert + text.slice(change.to);
    },
    emit: (state) => states.push(state),
    ...(options.stream ? { stream: options.stream } : {}),
  });

  return { session, states, ghosts, changes, carets };
}

const payload = {
  directive: 'ai' as const,
  instruction: 'tighten',
  type: 'replace' as const,
  from: 0,
  to: 5,
  originalText: 'Hello',
};

function sseStream() {
  return async (_request: unknown, options: { onDelta: (text: string) => void }) => {
    options.onDelta('Tighter');
    options.onDelta(' text.');
  };
}

describe('AiSession', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('streams, reaches ready, and accepts as one change', async () => {
    const h = harness({ stream: sseStream() as never });

    h.session.start(payload);
    await vi.runAllTimersAsync();

    expect(h.session.snapshot.phase).toBe('ready');
    expect(h.states.at(-1)?.card?.suggestion).toBe('Tighter text.');

    h.session.accept();
    expect(h.changes).toEqual([{ from: 0, to: 5, insert: 'Tighter text.' }]);
    expect(h.carets).toEqual(['Tighter text.'.length]);
    expect(h.session.snapshot.phase).toBe('idle');
  });

  it('treats an empty response as an error and refuses to accept (A-004)', async () => {
    const h = harness({ stream: (async () => {}) as never });

    h.session.start(payload);
    await vi.runAllTimersAsync();

    expect(h.session.snapshot.phase).toBe('error');
    h.session.accept();
    expect(h.changes).toEqual([]);
    expect(h.session.snapshot.message).toContain('No AI suggestion');
  });

  it('rejects a second request while one is in flight', async () => {
    let release: () => void = () => {};
    const stream = (async (_r: unknown, options: { onDelta: (t: string) => void }) => {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      options.onDelta('late');
    }) as never;
    const h = harness({ stream });

    h.session.start(payload);
    h.session.start(payload);

    expect(h.session.snapshot.message).toBe('AI request already in progress');
    release();
    await vi.runAllTimersAsync();
  });

  it('aborts a request that goes silent instead of hanging (A-005)', async () => {
    const h = harness({ stream: (async () => new Promise<void>(() => {})) as never });

    h.session.start(payload);
    expect(h.session.snapshot.phase).toBe('requested');

    await vi.advanceTimersByTimeAsync(AI_IDLE_TIMEOUT_MS + 10);

    expect(h.session.snapshot.phase).toBe('error');
    expect(h.session.snapshot.message).toContain('timed out');
    expect(h.ghosts.at(-1)).toBeNull();
  });

  it('stays silent when rejected with nothing pending (A-020)', () => {
    const h = harness();
    h.session.reject();
    expect(h.states).toEqual([]);
  });

  it('reports a rejection when a suggestion is live', async () => {
    const h = harness({ stream: sseStream() as never });
    h.session.start(payload);
    await vi.runAllTimersAsync();

    h.session.reject();
    expect(h.session.snapshot.phase).toBe('idle');
    expect(h.session.snapshot.message).toBe('AI suggestion rejected');
    expect(h.changes).toEqual([]);
  });

  it('drops a suggestion the document invalidates', async () => {
    const h = harness({ stream: sseStream() as never });
    h.session.start(payload);
    await vi.runAllTimersAsync();
    expect(h.session.snapshot.phase).toBe('ready');

    h.session.invalidateIfStale(2);

    expect(h.session.snapshot.phase).toBe('idle');
    expect(h.session.snapshot.message).toContain('stale');
    expect(h.session.snapshot.card).toBeNull();
  });

  it('leaves a suggestion alone when the version has not changed', async () => {
    const h = harness({ stream: sseStream() as never });
    h.session.start(payload);
    await vi.runAllTimersAsync();

    h.session.invalidateIfStale(1);
    expect(h.session.snapshot.phase).toBe('ready');
  });

  it('surfaces a stream failure as an error state', async () => {
    const h = harness({
      stream: (async () => {
        throw new Error('provider down');
      }) as never,
    });

    h.session.start(payload);
    await vi.runAllTimersAsync();

    expect(h.session.snapshot.phase).toBe('error');
    expect(h.session.snapshot.message).toContain('provider down');
    expect(h.ghosts.at(-1)).toBeNull();
  });
});
