import { db, LEGACY_DRAFT_SESSION, type SessionDraftRecord } from './db';
import { importRollbackDraft, mirrorDraftForRollback } from './draft-compatibility';

export function updateDrafts<T>(docId: string, change: () => Promise<T>): Promise<T> {
  return db.transaction('rw', db.documents, db.drafts, db.sessionDrafts, async () => {
    await importRollbackDraft(docId, db.drafts, db.sessionDrafts);
    const result = await change();
    const document = await db.documents.get(docId);
    if (document) await mirrorDraftForRollback(document, db.drafts, db.sessionDrafts);
    return result;
  });
}

/** A declined draft is kept this long so an accidental decline is recoverable. */
export const DECLINED_DRAFT_GRACE_MS = 3 * 24 * 60 * 60 * 1_000;

export async function saveDraft(
  docId: string,
  content: string,
  baseRev: number,
  now = Date.now(),
  sessionId = LEGACY_DRAFT_SESSION,
): Promise<SessionDraftRecord> {
  const draft = { docId, sessionId, content, updatedAt: now, baseRev };
  await updateDrafts(docId, () => db.sessionDrafts.put(draft));
  return draft;
}

export async function getDraft(docId: string, sessionId = LEGACY_DRAFT_SESSION) {
  return db.sessionDrafts.get([docId, sessionId]);
}

export async function clearDraft(docId: string, sessionId = LEGACY_DRAFT_SESSION) {
  await updateDrafts(docId, () => db.sessionDrafts.delete([docId, sessionId]));
}

export async function clearRecoveredDraft(draft: SessionDraftRecord): Promise<void> {
  await updateDrafts(draft.docId, async () => {
    const key: [string, string] = [draft.docId, draft.sessionId];
    const current = await db.sessionDrafts.get(key);
    if (current && matchesDraft(current, draft)) await db.sessionDrafts.delete(key);
  });
}

function matchesDraft(current: SessionDraftRecord, expected: SessionDraftRecord): boolean {
  return (
    current.content === expected.content &&
    current.updatedAt === expected.updatedAt &&
    current.baseRev === expected.baseRev
  );
}

/**
 * Marks a draft as declined rather than deleting it, so the user can still
 * recover it within the grace period (the prompt reappears, clearly marked).
 */
export async function declineDraft(
  docId: string,
  now = Date.now(),
  sessionId = LEGACY_DRAFT_SESSION,
  expected?: SessionDraftRecord,
): Promise<void> {
  await updateDrafts(docId, async () => {
    const key: [string, string] = [docId, sessionId];
    const current = await db.sessionDrafts.get(key);
    if (current && (!expected || matchesDraft(current, expected))) {
      await db.sessionDrafts.update(key, { declinedAt: now });
    }
  });
}

/** Removes declined drafts once their grace period has elapsed. */
export async function pruneDeclinedDrafts(now = Date.now()): Promise<number> {
  return db.transaction('rw', db.sessionDrafts, () =>
    db.sessionDrafts
      .filter(
        (draft) =>
          draft.declinedAt !== undefined && now - draft.declinedAt >= DECLINED_DRAFT_GRACE_MS,
      )
      .delete(),
  );
}
