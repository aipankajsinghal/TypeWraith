import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AutosaveSession,
  DRAFT_DELAY_MS,
  SNAPSHOT_INTERVAL_MS,
} from '../../../src/storage/autosave-session';

function harness() {
  const drafts: { content: string; baseRev: number }[] = [];
  const snapshots: string[] = [];
  let text = 'v1';

  const session = new AutosaveSession({
    docId: 'doc-1',
    text: () => text,
    baseRev: () => 3,
    saveDraft: async (_id, content, baseRev) => {
      drafts.push({ content, baseRev });
    },
    createSnapshot: async (_id, content) => {
      snapshots.push(content);
    },
  });

  return {
    session,
    drafts,
    snapshots,
    setText: (next: string) => {
      text = next;
    },
  };
}

describe('AutosaveSession', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('writes a draft after the delay, using text read at write time', async () => {
    const h = harness();
    h.session.scheduleDraft();
    h.setText('edited later');

    expect(h.drafts).toEqual([]);
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS);

    expect(h.drafts).toEqual([{ content: 'edited later', baseRev: 3 }]);
  });

  it('coalesces rapid edits into a single write', async () => {
    const h = harness();
    h.session.scheduleDraft();
    await vi.advanceTimersByTimeAsync(1_000);
    h.session.scheduleDraft();
    await vi.advanceTimersByTimeAsync(1_000);
    h.session.scheduleDraft();
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS);

    expect(h.drafts).toHaveLength(1);
  });

  it('cancels a pending draft when a save commits (A-007)', async () => {
    const h = harness();
    h.session.scheduleDraft();
    h.session.cancelPendingDraft();

    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS * 4);

    expect(h.drafts).toEqual([]);
  });

  it('flushes immediately for a page hide, without waiting for the delay', async () => {
    const h = harness();
    h.session.scheduleDraft();
    h.setText('about to close');

    await h.session.flushDraft();

    expect(h.drafts).toEqual([{ content: 'about to close', baseRev: 3 }]);
    // The scheduled timer must not produce a duplicate write later.
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS * 2);
    expect(h.drafts).toHaveLength(1);
  });

  it('reports a draft write failure instead of throwing', async () => {
    const errors: unknown[] = [];
    const session = new AutosaveSession({
      docId: 'doc-1',
      text: () => 'x',
      baseRev: () => 0,
      saveDraft: async () => {
        throw new Error('quota');
      },
      createSnapshot: async () => undefined,
      onError: (error) => errors.push(error),
    });

    await session.flushDraft();
    expect(errors).toHaveLength(1);
  });

  it('snapshots on the interval only once started, and stops on dispose', async () => {
    const h = harness();

    await vi.advanceTimersByTimeAsync(SNAPSHOT_INTERVAL_MS * 2);
    expect(h.snapshots).toEqual([]);

    h.session.startSnapshots();
    h.setText('snap-1');
    await vi.advanceTimersByTimeAsync(SNAPSHOT_INTERVAL_MS);
    h.setText('snap-2');
    await vi.advanceTimersByTimeAsync(SNAPSHOT_INTERVAL_MS);

    expect(h.snapshots).toEqual(['snap-1', 'snap-2']);

    h.session.dispose();
    await vi.advanceTimersByTimeAsync(SNAPSHOT_INTERVAL_MS * 3);
    expect(h.snapshots).toHaveLength(2);
  });

  it('does not start a second snapshot interval', async () => {
    const h = harness();
    h.session.startSnapshots();
    h.session.startSnapshots();
    await vi.advanceTimersByTimeAsync(SNAPSHOT_INTERVAL_MS);
    expect(h.snapshots).toHaveLength(1);
  });
});
