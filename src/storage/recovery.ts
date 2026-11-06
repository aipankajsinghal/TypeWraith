import { getDraft } from './autosave';
import type { DocumentRecord, DraftRecord } from './db';
import { getDocument } from './documents';

export interface RecoveryCandidate {
  document: DocumentRecord;
  draft: DraftRecord;
}

/** A draft is recoverable only when it is newer than the last explicit save. */
export async function findRecovery(docId: string): Promise<RecoveryCandidate | null> {
  const [document, draft] = await Promise.all([getDocument(docId), getDraft(docId)]);
  if (!document || !draft) return null;
  if (draft.updatedAt <= document.committedAt) return null;
  return { document, draft };
}
