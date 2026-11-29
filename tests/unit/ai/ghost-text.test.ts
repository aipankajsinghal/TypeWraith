import { describe, expect, it } from 'vitest';
import { GhostController, type GhostRequest } from '../../../src/ai/ghost-text';

function request(overrides: Partial<GhostRequest> = {}): GhostRequest {
  return {
    requestId: 'r1',
    type: 'replace',
    from: 10,
    to: 20,
    instruction: 'tighten',
    originalText: 'old text',
    docChangeSeq: 3,
    ...overrides,
  };
}

describe('GhostController (FR-007)', () => {
  it('walks requested → streaming → ready → accepted', () => {
    const ghost = new GhostController();
    expect(ghost.begin(request())).toBe(true);
    expect(ghost.snapshot.phase).toBe('requested');

    ghost.append('Tighter');
    expect(ghost.snapshot.phase).toBe('streaming');
    ghost.append(' text.');
    ghost.finish();
    expect(ghost.snapshot).toMatchObject({ phase: 'ready', text: 'Tighter text.' });

    expect(ghost.accept()).toEqual({ request: request(), text: 'Tighter text.' });
    expect(ghost.snapshot.phase).toBe('idle');
  });

  it('rejects a second request while one is active (FR-007-AC-7)', () => {
    const ghost = new GhostController();
    ghost.begin(request());
    expect(ghost.begin(request({ requestId: 'r2' }))).toBe(false);
  });

  it('cancels and discards partial text', () => {
    const ghost = new GhostController();
    ghost.begin(request());
    ghost.append('partial');
    ghost.cancel();
    expect(ghost.snapshot).toEqual({ phase: 'idle', request: null, text: '' });
  });

  it('fails without touching the document state', () => {
    const ghost = new GhostController();
    ghost.begin(request());
    ghost.fail('network down');
    expect(ghost.snapshot).toMatchObject({ phase: 'error', error: 'network down' });
    expect(ghost.accept()).toBeNull();
  });

  it('allows a retry after a failure (FR-007-AC-9)', () => {
    const ghost = new GhostController();
    ghost.begin(request({ requestId: 'r1' }));
    ghost.fail('network down');

    expect(ghost.begin(request({ requestId: 'r2' }))).toBe(true);
    expect(ghost.snapshot).toMatchObject({ phase: 'requested', request: { requestId: 'r2' } });

    ghost.append('fresh');
    ghost.finish();
    expect(ghost.accept()).toEqual({ request: request({ requestId: 'r2' }), text: 'fresh' });
  });

  it('invalidates when the document version changes (FR-007-AC-8)', () => {
    const ghost = new GhostController();
    ghost.begin(request({ docChangeSeq: 4 }));
    ghost.append('text');
    expect(ghost.invalidateIfStale(4)).toBe(false);
    expect(ghost.invalidateIfStale(5)).toBe(true);
    expect(ghost.snapshot.phase).toBe('idle');
  });

  it('does not invalidate an idle controller', () => {
    expect(new GhostController().invalidateIfStale(99)).toBe(false);
  });
});
