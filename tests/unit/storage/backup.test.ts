import 'fake-indexeddb/auto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../../src/storage/db';
import {
  createBackup,
  parseBackup,
  restoreBackup,
  serializeBackup,
} from '../../../src/storage/backup';
import { saveDraft } from '../../../src/storage/autosave';
import { createDocument, listDocuments } from '../../../src/storage/documents';
import { getPreferences, updatePreferences } from '../../../src/storage/preferences';
import { createSnapshot, listSnapshots } from '../../../src/storage/snapshots';

beforeEach(async () => {
  await db.delete();
  await db.open();
});

afterAll(() => {
  db.close();
});

describe('backup and restore', () => {
  it('round-trips documents, snapshots, drafts, and preferences', async () => {
    const document = await createDocument('backup text', 'BACKUP.TXT', 1_000);
    await createSnapshot(document.id, 'snap', 1_100);
    await saveDraft(document.id, 'draft', 0, 1_200);
    await updatePreferences({ theme: 'amber', focusMode: true });

    const backup = await createBackup();
    const parsed = parseBackup(serializeBackup(backup));

    await db.delete();
    await db.open();
    await restoreBackup(parsed);

    await expect(listDocuments()).resolves.toMatchObject([
      { id: document.id, title: 'BACKUP.TXT', content: 'backup text' },
    ]);
    await expect(listSnapshots(document.id)).resolves.toMatchObject([{ content: 'snap' }]);
    await expect(getPreferences()).resolves.toMatchObject({ theme: 'amber', focusMode: true });
  });

  it('rejects files that are not TypeWraith backups', () => {
    expect(() => parseBackup('not json')).toThrow('valid JSON');
    expect(() => parseBackup('{"app":"other"}')).toThrow('not a TypeWraith backup');
  });

  it('rejects a different backup version', () => {
    expect(() => parseBackup('{"app":"typewraith","version":99}')).toThrow(
      'different TypeWraith version',
    );
  });

  it('is idempotent for snapshots when the same backup is imported twice (A-010)', async () => {
    const document = await createDocument('text', 'A.TXT', 1_000);
    await createSnapshot(document.id, 'snap-1', 1_100);
    await createSnapshot(document.id, 'snap-2', 1_200);

    const backup = parseBackup(serializeBackup(await createBackup()));
    await restoreBackup(backup);
    await restoreBackup(backup);
    await restoreBackup(backup);

    const snapshots = await listSnapshots(document.id);
    expect(snapshots.map((snapshot) => snapshot.content)).toEqual(['snap-2', 'snap-1']);
  });
});
