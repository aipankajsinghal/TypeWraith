import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { db, TypeWraithDatabase } from '../../../src/storage/db';
import {
  clearDraft,
  declineDraft,
  getDraft,
  pruneDeclinedDrafts,
  saveDraft,
  DECLINED_DRAFT_GRACE_MS,
} from '../../../src/storage/autosave';
import {
  commitDocument,
  createDocument,
  deleteDocument,
  getDocument,
  listDocuments,
} from '../../../src/storage/documents';
import { findRecovery } from '../../../src/storage/recovery';
import { createSnapshot, listSnapshots } from '../../../src/storage/snapshots';
import {
  DEFAULT_PREFERENCES,
  getPreferences,
  updatePreferences,
} from '../../../src/storage/preferences';

beforeEach(async () => {
  await db.delete();
  await db.open();
});

afterAll(() => {
  db.close();
});

describe('documents', () => {
  it('creates, lists, and reads documents newest first', async () => {
    const first = await createDocument('one', 'ONE.TXT', 1_000);
    const second = await createDocument('two', 'TWO.TXT', 2_000);

    await expect(listDocuments()).resolves.toEqual([second, first]);
    await expect(getDocument(first.id)).resolves.toEqual(first);
  });

  it('explicit save advances the committed version and clears the draft (FR-005-AC-1)', async () => {
    const doc = await createDocument('draft', 'TEST.TXT', 1_000);
    await saveDraft(doc.id, 'draft', 0, 2_000);

    const committed = await commitDocument(doc.id, 'hello', 3_000, 0);
    expect(committed).toMatchObject({
      content: 'hello',
      committedAt: 3_000,
      committedRev: 1,
      updatedAt: 3_000,
    });
    await expect(getDraft(doc.id)).resolves.toBeUndefined();
  });

  it('deletes the document, snapshots, and draft together', async () => {
    const doc = await createDocument('text', 'TEST.TXT', 1_000);
    await createSnapshot(doc.id, 'snap', 1_100);
    await saveDraft(doc.id, 'draft', 0, 1_200);

    await deleteDocument(doc.id);

    await expect(getDocument(doc.id)).resolves.toBeUndefined();
    await expect(listSnapshots(doc.id)).resolves.toEqual([]);
    await expect(getDraft(doc.id)).resolves.toBeUndefined();
  });
});

describe('recovery', () => {
  it('migrates a v1 recovery draft to the session store (TW-02)', async () => {
    const legacy = new Dexie(crypto.randomUUID());
    legacy.version(1).stores({
      documents: 'id, updatedAt, committedAt',
      snapshots: '++id, docId, createdAt, [docId+createdAt]',
      drafts: 'docId, updatedAt',
      preferences: 'key',
    });
    await legacy
      .table('drafts')
      .put({ docId: 'doc', content: 'old draft', baseRev: 0, updatedAt: 1 });
    legacy.close();
    const upgraded = new TypeWraithDatabase(legacy.name);
    try {
      await upgraded.open();
      await expect(upgraded.sessionDrafts.get(['doc', 'legacy'])).resolves.toMatchObject({
        content: 'old draft',
      });
    } finally {
      await upgraded.delete();
    }
  });

  it('keeps other session drafts when a revision commits (TW-02)', async () => {
    const doc = await createDocument('base', 'TEST.TXT', 1_000);
    await saveDraft(doc.id, 'first', 0, 2_000, 'a');
    await saveDraft(doc.id, 'second', 0, 2_000, 'b');
    await commitDocument(doc.id, 'first', 2_000, 0, 'a');

    await expect(commitDocument(doc.id, 'second', 2_000, 0, 'b')).rejects.toThrow('changed');
    await expect(getDocument(doc.id)).resolves.toMatchObject({ content: 'first' });
    await expect(getDraft(doc.id, 'a')).resolves.toBeUndefined();
    await expect(findRecovery(doc.id)).resolves.toMatchObject({
      draft: { sessionId: 'b', content: 'second' },
    });
  });

  it('mirrors candidate drafts for rollback and reimports rollback edits without replacing other sessions', async () => {
    const doc = await createDocument('base', 'TEST.TXT', 1_000);
    await commitDocument(doc.id, 'base', 2_000, 0);
    await saveDraft(doc.id, 'other session', 1, 2_100, 'other');
    await saveDraft(doc.id, 'candidate draft', 1, 2_200, 'candidate');
    await expect(db.drafts.get(doc.id)).resolves.toMatchObject({
      content: 'candidate draft',
      mirroredSession: 'candidate',
    });
    await db.drafts.put({ docId: doc.id, content: 'rollback draft', baseRev: 1, updatedAt: 2_300 });
    const recovery = await findRecovery(doc.id);
    expect(recovery?.draft.content).toBe('rollback draft');
    await expect(getDraft(doc.id, 'candidate')).resolves.toMatchObject({
      content: 'candidate draft',
    });
    await expect(getDraft(doc.id, 'other')).resolves.toMatchObject({ content: 'other session' });
    await commitDocument(doc.id, 'rollback draft', 2_400, 1, 'forward', recovery?.draft);
    await expect(getDraft(doc.id)).resolves.toBeUndefined();
    await expect(db.drafts.get(doc.id)).resolves.toBeUndefined();
    await expect(findRecovery(doc.id)).resolves.toMatchObject({
      draft: { content: 'candidate draft' },
    });
  });

  it('reconciles both draft stores left by an earlier v3 rollback', async () => {
    const previous = new Dexie(crypto.randomUUID());
    previous.version(3.1).stores({
      documents: 'id, updatedAt, committedAt',
      snapshots: '++id, docId, createdAt, [docId+createdAt]',
      drafts: 'docId, updatedAt',
      sessionDrafts: '[docId+sessionId], docId',
      preferences: 'key',
    });
    await previous.table('documents').put({
      id: 'doc',
      title: 'TEST.TXT',
      content: 'committed',
      committedAt: 1_000,
      committedRev: 1,
    });
    await previous.table('sessionDrafts').put({
      docId: 'doc',
      sessionId: 'v3',
      content: 'v3 draft',
      updatedAt: 1_100,
      baseRev: 1,
    });
    await previous.table('drafts').put({
      docId: 'doc',
      content: 'v1 rollback draft',
      updatedAt: 1_200,
      baseRev: 1,
    });
    previous.close();
    const upgraded = new TypeWraithDatabase(previous.name);
    try {
      await upgraded.open();
      await expect(upgraded.sessionDrafts.count()).resolves.toBe(2);
      await expect(upgraded.drafts.get('doc')).resolves.toMatchObject({
        content: 'v1 rollback draft',
        mirroredSession: 'legacy',
      });
    } finally {
      await upgraded.delete();
    }
  });

  it('recovers only a draft newer than the last explicit save (FR-005-AC-11)', async () => {
    const doc = await createDocument('base', 'TEST.TXT', 1_000);
    await commitDocument(doc.id, 'base', 2_000, 0);

    await saveDraft(doc.id, 'older', 1, 1_500);
    await expect(findRecovery(doc.id)).resolves.toBeNull();

    await saveDraft(doc.id, 'newer', 1, 3_000);
    await expect(findRecovery(doc.id)).resolves.toMatchObject({
      draft: { content: 'newer', updatedAt: 3_000 },
      document: { content: 'base', committedAt: 2_000 },
    });

    await clearDraft(doc.id);
    await expect(findRecovery(doc.id)).resolves.toBeNull();
  });

  it('ignores a draft identical to the saved content (A-007)', async () => {
    const doc = await createDocument('base', 'TEST.TXT', 1_000);
    await commitDocument(doc.id, 'same text', 2_000, 0);
    await saveDraft(doc.id, 'same text', 1, 3_000);

    await expect(findRecovery(doc.id)).resolves.toBeNull();
  });

  it('keeps a declined draft for the grace period, then discards it', async () => {
    const doc = await createDocument('base', 'TEST.TXT', 1_000);
    await commitDocument(doc.id, 'base', 2_000, 0);
    await saveDraft(doc.id, 'declined work', 1, 3_000);

    await declineDraft(doc.id, 4_000);

    // Still recoverable straight away, flagged as declined rather than hidden.
    await expect(findRecovery(doc.id)).resolves.toMatchObject({
      previouslyDeclined: true,
      draft: { content: 'declined work' },
    });

    // Inside the grace window it survives a prune.
    await expect(pruneDeclinedDrafts(4_000 + 60_000)).resolves.toBe(0);
    await expect(getDraft(doc.id)).resolves.toBeDefined();

    // Past the window it is cleaned up.
    await expect(pruneDeclinedDrafts(4_000 + DECLINED_DRAFT_GRACE_MS)).resolves.toBe(1);
    await expect(getDraft(doc.id)).resolves.toBeUndefined();
  });

  it('never prunes a draft the user has not declined', async () => {
    const doc = await createDocument('base', 'TEST.TXT', 1_000);
    await saveDraft(doc.id, 'live work', 0, 2_000);

    await expect(pruneDeclinedDrafts(2_000 + DECLINED_DRAFT_GRACE_MS * 10)).resolves.toBe(0);
    await expect(getDraft(doc.id)).resolves.toBeDefined();
  });
});

describe('snapshots', () => {
  it('retains five recent snapshots without advancing the commit (FR-005-AC-9)', async () => {
    const doc = await createDocument('base', 'TEST.TXT', 1_000);
    await commitDocument(doc.id, 'base', 1_100, 0);

    for (let index = 1; index <= 7; index += 1) {
      await createSnapshot(doc.id, `snap-${index}`, 1_000 + index);
    }

    const snapshots = await listSnapshots(doc.id);
    expect(snapshots).toHaveLength(5);
    expect(snapshots.map((snapshot) => snapshot.content)).toEqual([
      'snap-7',
      'snap-6',
      'snap-5',
      'snap-4',
      'snap-3',
    ]);

    const document = await getDocument(doc.id);
    expect(document?.committedRev).toBe(1);
    expect(document?.committedAt).toBe(1_100);
  });

  it('never stores two identical snapshots in a row (A-009)', async () => {
    const doc = await createDocument('base', 'TEST.TXT', 1_000);
    await createSnapshot(doc.id, 'distinct-v1', 1_000);

    // Simulate ten idle minutes of the 2-minute timer with no edits.
    for (let index = 1; index <= 5; index += 1) {
      const written = await createSnapshot(doc.id, 'unchanged-text', 2_000 + index);
      if (index > 1) expect(written).toBeNull();
    }
    await createSnapshot(doc.id, 'unchanged-text', 9_000);

    const snapshots = await listSnapshots(doc.id);
    expect(snapshots.map((snapshot) => snapshot.content)).toEqual([
      'unchanged-text',
      'distinct-v1',
    ]);
  });
});

describe('preferences', () => {
  it('returns defaults and persists updates', async () => {
    await expect(getPreferences()).resolves.toEqual(DEFAULT_PREFERENCES);

    await updatePreferences({ theme: 'amber', keyboardMode: 'classic' });
    await expect(getPreferences()).resolves.toEqual({
      ...DEFAULT_PREFERENCES,
      theme: 'amber',
      keyboardMode: 'classic',
    });
  });
});
