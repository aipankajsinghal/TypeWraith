import { db, type SnapshotRecord } from './db';

export const SNAPSHOT_RETENTION = 5;

/**
 * Skips the write when the content matches the newest snapshot, so an idle dirty
 * document cannot fill the retention window with identical copies.
 */
export async function createSnapshot(
  docId: string,
  content: string,
  now = Date.now(),
): Promise<SnapshotRecord | null> {
  return db.transaction('rw', db.snapshots, async () => {
    const existing = await db.snapshots.where('docId').equals(docId).sortBy('createdAt');
    const newest = existing[existing.length - 1];
    if (newest && newest.content === content) return null;

    const rev = existing.reduce((max, snapshot) => Math.max(max, snapshot.rev), 0) + 1;
    const snapshot: SnapshotRecord = { docId, rev, content, createdAt: now };
    const id = await db.snapshots.add(snapshot);

    while (existing.length + 1 > SNAPSHOT_RETENTION) {
      const oldest = existing.shift();
      if (oldest?.id !== undefined) await db.snapshots.delete(oldest.id);
    }

    return { ...snapshot, id };
  });
}

export async function listSnapshots(docId: string): Promise<SnapshotRecord[]> {
  return db.snapshots.where('docId').equals(docId).reverse().sortBy('createdAt');
}
