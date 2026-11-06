import { db, type DraftRecord } from './db';

export async function saveDraft(
  docId: string,
  content: string,
  baseRev: number,
  now = Date.now(),
): Promise<DraftRecord> {
  const draft: DraftRecord = { docId, content, updatedAt: now, baseRev };
  await db.drafts.put(draft);
  return draft;
}

export async function getDraft(docId: string): Promise<DraftRecord | undefined> {
  return db.drafts.get(docId);
}

export async function clearDraft(docId: string): Promise<void> {
  await db.drafts.delete(docId);
}
