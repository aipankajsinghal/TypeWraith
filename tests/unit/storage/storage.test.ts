import 'fake-indexeddb/auto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../../src/storage/db';
import { clearDraft, getDraft, saveDraft } from '../../../src/storage/autosave';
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

    const committed = await commitDocument(doc.id, 'hello', 3_000);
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
  it('recovers only a draft newer than the last explicit save (FR-005-AC-11)', async () => {
    const doc = await createDocument('base', 'TEST.TXT', 1_000);
    await commitDocument(doc.id, 'base', 2_000);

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
});

describe('snapshots', () => {
  it('retains five recent snapshots without advancing the commit (FR-005-AC-9)', async () => {
    const doc = await createDocument('base', 'TEST.TXT', 1_000);
    await commitDocument(doc.id, 'base', 1_100);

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
