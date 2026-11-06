import { db, type DocumentRecord } from './db';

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

export async function commitDocument(
  id: string,
  content: string,
  now = Date.now(),
): Promise<DocumentRecord> {
  return db.transaction('rw', db.documents, db.drafts, async () => {
    const document = await db.documents.get(id);
    if (!document) throw new Error(`Document not found: ${id}`);

    const committed: DocumentRecord = {
      ...document,
      content,
      updatedAt: now,
      committedAt: now,
      committedRev: document.committedRev + 1,
    };
    await db.documents.put(committed);
    await db.drafts.delete(id);
    return committed;
  });
}

export async function deleteDocument(id: string): Promise<void> {
  await db.transaction('rw', db.documents, db.snapshots, db.drafts, async () => {
    await db.documents.delete(id);
    await db.snapshots.where('docId').equals(id).delete();
    await db.drafts.delete(id);
  });
}
