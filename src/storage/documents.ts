import { db, LEGACY_DRAFT_SESSION, type DocumentRecord, type SessionDraftRecord } from './db';
import { clearRecoveredDraft, updateDrafts } from './autosave';

export const DEFAULT_TITLE = 'UNTITLED.TXT';

export function newDocumentRecord(
  content = '',
  title = DEFAULT_TITLE,
  now = Date.now(),
): DocumentRecord {
  return {
    id: crypto.randomUUID(),
    title,
    content,
    createdAt: now,
    updatedAt: now,
    committedAt: 0,
    committedRev: 0,
  };
}

export async function listDocuments(): Promise<DocumentRecord[]> {
  return db.documents.orderBy('updatedAt').reverse().toArray();
}

export async function getDocument(id: string): Promise<DocumentRecord | undefined> {
  return db.documents.get(id);
}

export async function createDocument(
  content = '',
  title = DEFAULT_TITLE,
  now = Date.now(),
): Promise<DocumentRecord> {
  const document = newDocumentRecord(content, title, now);
  await db.documents.add(document);
  return document;
}

export class DocumentConflictError extends Error {}

export async function commitDocument(
  id: string,
  content: string,
  now: number,
  expectedRev: number,
  sessionId = LEGACY_DRAFT_SESSION,
  recoveredDraft?: SessionDraftRecord,
): Promise<DocumentRecord> {
  return updateDrafts(id, async () => {
    const document = await db.documents.get(id);
    if (!document || document.committedRev !== expectedRev) {
      throw new DocumentConflictError('This document was changed or removed elsewhere.');
    }

    const committed: DocumentRecord = {
      ...document,
      content,
      updatedAt: now,
      committedAt: now,
      committedRev: document.committedRev + 1,
    };
    await db.documents.put(committed);
    await db.sessionDrafts.delete([id, sessionId]);
    if (recoveredDraft?.docId === id) await clearRecoveredDraft(recoveredDraft);
    return committed;
  });
}

export async function deleteDocument(id: string): Promise<void> {
  await db.transaction('rw', db.documents, db.snapshots, db.sessionDrafts, db.drafts, async () => {
    await db.documents.delete(id);
    await db.snapshots.where('docId').equals(id).delete();
    await db.sessionDrafts.where('docId').equals(id).delete();
    await db.drafts.delete(id);
  });
}
