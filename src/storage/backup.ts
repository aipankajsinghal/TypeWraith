import {
  db,
  type DocumentRecord,
  type DraftRecord,
  type PreferenceRecord,
  type SnapshotRecord,
} from './db';

export const BACKUP_VERSION = 1;

export interface BackupFile {
  app: 'typewraith';
  version: number;
  exportedAt: number;
  documents: DocumentRecord[];
  snapshots: SnapshotRecord[];
  drafts: DraftRecord[];
  preferences: PreferenceRecord[];
}

export interface RestoreCounts {
  documents: number;
  snapshots: number;
  drafts: number;
  preferences: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isDocument(value: unknown): value is DocumentRecord {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    typeof value['title'] === 'string' &&
    typeof value['content'] === 'string' &&
    typeof value['createdAt'] === 'number' &&
    typeof value['updatedAt'] === 'number' &&
    typeof value['committedAt'] === 'number' &&
    typeof value['committedRev'] === 'number'
  );
}

function isSnapshot(value: unknown): value is SnapshotRecord {
  return (
    isRecord(value) &&
    typeof value['docId'] === 'string' &&
    typeof value['rev'] === 'number' &&
    typeof value['content'] === 'string' &&
    typeof value['createdAt'] === 'number'
  );
}

function isDraft(value: unknown): value is DraftRecord {
  return (
    isRecord(value) &&
    typeof value['docId'] === 'string' &&
    typeof value['content'] === 'string' &&
    typeof value['updatedAt'] === 'number' &&
    typeof value['baseRev'] === 'number'
  );
}

function isPreference(value: unknown): value is PreferenceRecord {
  return isRecord(value) && typeof value['key'] === 'string';
}

export async function createBackup(): Promise<BackupFile> {
  const [documents, snapshots, drafts, preferences] = await Promise.all([
    db.documents.toArray(),
    db.snapshots.toArray(),
    db.drafts.toArray(),
    db.preferences.toArray(),
  ]);

  return {
    app: 'typewraith',
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    documents,
    snapshots,
    drafts,
    preferences,
  };
}

export function serializeBackup(backup: BackupFile): string {
  return JSON.stringify(backup, null, 2);
}

export function parseBackup(text: string): BackupFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON.');
  }

  if (!isRecord(raw) || raw['app'] !== 'typewraith') {
    throw new Error('That file is not a TypeWraith backup.');
  }
  if (raw['version'] !== BACKUP_VERSION) {
    throw new Error('That backup was made by a different TypeWraith version.');
  }

  const documents = Array.isArray(raw['documents']) ? raw['documents'] : [];
  const snapshots = Array.isArray(raw['snapshots']) ? raw['snapshots'] : [];
  const drafts = Array.isArray(raw['drafts']) ? raw['drafts'] : [];
  const preferences = Array.isArray(raw['preferences']) ? raw['preferences'] : [];

  if (!documents.every(isDocument)) throw new Error('The backup has an invalid document.');
  if (!snapshots.every(isSnapshot)) throw new Error('The backup has an invalid snapshot.');
  if (!drafts.every(isDraft)) throw new Error('The backup has an invalid draft.');
  if (!preferences.every(isPreference)) throw new Error('The backup has invalid preferences.');

  return {
    app: 'typewraith',
    version: BACKUP_VERSION,
    exportedAt: typeof raw['exportedAt'] === 'number' ? raw['exportedAt'] : Date.now(),
    documents,
    snapshots,
    drafts,
    preferences,
  };
}

/** Merges the backup into this browser: matching IDs are replaced, others are kept. */
export async function restoreBackup(backup: BackupFile): Promise<RestoreCounts> {
  return db.transaction('rw', db.documents, db.snapshots, db.drafts, db.preferences, async () => {
    if (backup.documents.length > 0) await db.documents.bulkPut(backup.documents);
    for (const snapshot of backup.snapshots) {
      await db.snapshots.add({
        docId: snapshot.docId,
        rev: snapshot.rev,
        content: snapshot.content,
        createdAt: snapshot.createdAt,
      });
    }
    if (backup.drafts.length > 0) await db.drafts.bulkPut(backup.drafts);
    if (backup.preferences.length > 0) await db.preferences.bulkPut(backup.preferences);

    return {
      documents: backup.documents.length,
      snapshots: backup.snapshots.length,
      drafts: backup.drafts.length,
      preferences: backup.preferences.length,
    };
  });
}
