import Dexie, { type Table } from 'dexie';
import {
  importRollbackDraft,
  LEGACY_DRAFT_SESSION,
  mirrorDraftForRollback,
} from './draft-compatibility';

export { LEGACY_DRAFT_SESSION } from './draft-compatibility';

export interface DocumentRecord {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  committedAt: number;
  committedRev: number;
}

export interface SnapshotRecord {
  id?: number;
  docId: string;
  rev: number;
  content: string;
  createdAt: number;
}

export interface DraftRecord {
  docId: string;
  content: string;
  updatedAt: number;
  baseRev: number;
  /** Set when the user declined recovery; the draft is discarded after a grace period. */
  declinedAt?: number;
}

export interface SessionDraftRecord extends DraftRecord {
  sessionId: string;
}

export interface RollbackDraftRecord extends DraftRecord {
  mirroredSession?: string;
}

export interface PreferenceRecord {
  key: string;
  value: unknown;
}

export class TypeWraithDatabase extends Dexie {
  documents!: Table<DocumentRecord, string>;
  snapshots!: Table<SnapshotRecord, number>;
  drafts!: Table<RollbackDraftRecord, string>;
  sessionDrafts!: Table<SessionDraftRecord, [string, string]>;
  preferences!: Table<PreferenceRecord, string>;

  constructor(name = 'typewraith') {
    super(name);
    this.version(1).stores({
      documents: 'id, updatedAt, committedAt',
      snapshots: '++id, docId, createdAt, [docId+createdAt]',
      drafts: 'docId, updatedAt',
      preferences: 'key',
    });
    this.version(2)
      .stores({ sessionDrafts: '[docId+sessionId], docId' })
      .upgrade(async (transaction) => {
        const drafts: DraftRecord[] = await transaction.table('drafts').toArray();
        await transaction
          .table('sessionDrafts')
          .bulkAdd(drafts.map((draft) => ({ ...draft, sessionId: LEGACY_DRAFT_SESSION })));
      });
    this.version(3).stores({ drafts: null });
    this.version(4)
      .stores({ drafts: 'docId, updatedAt' })
      .upgrade(async (transaction) => {
        const documents = await transaction.table<DocumentRecord, string>('documents').toArray();
        const rollbackDrafts = transaction.table<RollbackDraftRecord, string>('drafts');
        const sessionDrafts = transaction.table<SessionDraftRecord, [string, string]>(
          'sessionDrafts',
        );
        for (const document of documents) {
          await importRollbackDraft(document.id, rollbackDrafts, sessionDrafts);
          await mirrorDraftForRollback(document, rollbackDrafts, sessionDrafts);
        }
      });
  }
}

export const db = new TypeWraithDatabase();
