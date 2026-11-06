import Dexie, { type Table } from 'dexie';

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
}

export interface PreferenceRecord {
  key: string;
  value: unknown;
}

export class TypeWraithDatabase extends Dexie {
  documents!: Table<DocumentRecord, string>;
  snapshots!: Table<SnapshotRecord, number>;
  drafts!: Table<DraftRecord, string>;
  preferences!: Table<PreferenceRecord, string>;

  constructor(name = 'typewraith') {
    super(name);
    this.version(1).stores({
      documents: 'id, updatedAt, committedAt',
      snapshots: '++id, docId, createdAt, [docId+createdAt]',
      drafts: 'docId, updatedAt',
      preferences: 'key',
    });
  }
}

export const db = new TypeWraithDatabase();
