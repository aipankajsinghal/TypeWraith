import type { Table } from 'dexie';
import type { DocumentRecord, RollbackDraftRecord, SessionDraftRecord } from './db';

export const LEGACY_DRAFT_SESSION = 'legacy';

export function recoverableDrafts(document: DocumentRecord, drafts: SessionDraftRecord[]) {
  return drafts
    .filter(
      (draft) =>
        draft.content !== document.content &&
        (draft.sessionId !== LEGACY_DRAFT_SESSION || draft.updatedAt > document.committedAt),
    )
    .sort(
      (a, b) =>
        Number(a.declinedAt !== undefined) - Number(b.declinedAt !== undefined) ||
        b.updatedAt - a.updatedAt,
    );
}

export async function importRollbackDraft(
  docId: string,
  rollbackDrafts: Table<RollbackDraftRecord, string>,
  sessionDrafts: Table<SessionDraftRecord, [string, string]>,
) {
  const draft = await rollbackDrafts.get(docId);
  if (draft && draft.mirroredSession === undefined) {
    await sessionDrafts.put({ ...draft, sessionId: LEGACY_DRAFT_SESSION });
  }
}

export async function mirrorDraftForRollback(
  document: DocumentRecord,
  rollbackDrafts: Table<RollbackDraftRecord, string>,
  sessionDrafts: Table<SessionDraftRecord, [string, string]>,
) {
  const drafts = await sessionDrafts.where('docId').equals(document.id).toArray();
  // Legacy saves cannot detect revision conflicts. Divergent drafts stay
  // available in the session store for recovery as a separate copy.
  const latest = recoverableDrafts(document, drafts).find(
    (draft) => draft.declinedAt === undefined && draft.baseRev === document.committedRev,
  );
  if (!latest) {
    await rollbackDrafts.delete(document.id);
    return;
  }
  await rollbackDrafts.put({
    docId: latest.docId,
    content: latest.content,
    baseRev: latest.baseRev,
    // The legacy reader compares timestamps even when session revisions differ.
    updatedAt: Math.max(latest.updatedAt, document.committedAt + 1),
    mirroredSession: latest.sessionId,
  });
}
