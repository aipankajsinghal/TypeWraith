import { db, type DocumentRecord, type SessionDraftRecord } from './db';
import { recoverableDrafts } from './draft-compatibility';
import { updateDrafts } from './autosave';

export interface RecoveryCandidate {
  document: DocumentRecord;
  draft: SessionDraftRecord;
  /** The user already declined this draft; it is inside its grace period. */
  previouslyDeclined: boolean;
}

/**
 * Prefer drafts still awaiting review. Legacy drafts retain their timestamp rule.
 */
export async function findRecovery(docId: string): Promise<RecoveryCandidate | null> {
  return updateDrafts(docId, async () => {
    const document = await db.documents.get(docId);
    if (!document) return null;
    const drafts = await db.sessionDrafts.where('docId').equals(docId).toArray();
    const [draft] = recoverableDrafts(document, drafts);
    return draft ? { document, draft, previouslyDeclined: draft.declinedAt !== undefined } : null;
  });
}
