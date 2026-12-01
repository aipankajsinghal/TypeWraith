import { describe, expect, it } from 'vitest';
import { GhostController, ghostInsertion, type GhostRequest } from '../../../src/ai/ghost-text';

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

describe('ghostInsertion (A-002)', () => {
  it('keeps generated text on its own line when text follows the directive', () => {
    const doc = '.ghost 20\nNext para';
    const anchor = '.ghost 20\n'.length;
    const { insert } = ghostInsertion(doc, anchor, 'GENERATED');
    expect(insert).toBe('GENERATED\n');
    expect(doc.slice(0, anchor) + insert + doc.slice(anchor)).toBe(
      '.ghost 20\nGENERATED\nNext para',
    );
  });

  it('adds a leading newline at EOF without a trailing newline', () => {
    const doc = 'Intro.\n\n.ghost 20';
    const { insert } = ghostInsertion(doc, doc.length, 'GENERATED');
    expect(insert).toBe('\nGENERATED');
    expect(doc + insert).toBe('Intro.\n\n.ghost 20\nGENERATED');
  });

  it('does not double up existing newlines', () => {
    const doc = '.ghost 20\n\nNext para';
    const anchor = '.ghost 20\n'.length;
    expect(ghostInsertion(doc, anchor, 'GENERATED').insert).toBe('GENERATED');
  });

  it('places the caret after the generated text', () => {
    const doc = '.ghost 20\nNext';
    const anchor = '.ghost 20\n'.length;
    const { insert, caret } = ghostInsertion(doc, anchor, 'abc');
    expect(caret).toBe(anchor + 'abc'.length);
    expect(insert.slice(0, 3)).toBe('abc');
  });
});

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

  it('treats an empty response as a failure, not a ready suggestion (A-004)', () => {
    const ghost = new GhostController();
    ghost.begin(request());
    ghost.finish();

    expect(ghost.snapshot.phase).toBe('error');
    expect(ghost.accept()).toBeNull();
  });

  it('treats a whitespace-only response as empty', () => {
    const ghost = new GhostController();
    ghost.begin(request());
    ghost.append('  \n ');
    ghost.finish();
    expect(ghost.snapshot.phase).toBe('error');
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
