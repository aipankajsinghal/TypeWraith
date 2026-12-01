import { useRef } from 'react';
import type { Preferences } from '../commands/registry';
import type { DocumentRecord } from '../storage/db';

export interface OpeningMenuProps {
  documents: DocumentRecord[];
  preferences: Preferences;
  onNew: () => void;
  onOpen: (document: DocumentRecord) => void;
  onImport: (name: string, content: string) => void;
  onDelete: (document: DocumentRecord) => void;
  onPreferencesChange: (partial: Partial<Preferences>) => void;
  onBackup: () => void;
  onImportBackup: (file: File) => void;
}

function formatDate(timestamp: number): string {
  if (!timestamp) return 'unsaved';
  return new Date(timestamp).toLocaleString();
}

export default function OpeningMenu({
  documents,
  preferences,
  onNew,
  onOpen,
  onImport,
  onDelete,
  onPreferencesChange,
  onBackup,
  onImportBackup,
}: OpeningMenuProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const backupRef = useRef<HTMLInputElement>(null);

  return (
    <div data-testid="opening-menu" className="mx-auto w-full max-w-3xl p-6 font-mono">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onNew}
          className="border border-(--fg) px-3 py-1 text-sm text-(--fg)"
        >
          New document
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="border border-(--dim) px-3 py-1 text-sm text-(--dim)"
        >
          Import .txt / .md
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".txt,.md,text/plain,text/markdown"
          className="hidden"
          data-testid="import-text-input"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            void file.text().then((content) => onImport(file.name, content));
            event.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={onBackup}
          className="border border-(--dim) px-3 py-1 text-sm text-(--dim)"
        >
          Download backup
        </button>
        <button
          type="button"
          onClick={() => backupRef.current?.click()}
          className="border border-(--dim) px-3 py-1 text-sm text-(--dim)"
        >
          Import backup
        </button>
        <input
          ref={backupRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          data-testid="import-backup-input"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onImportBackup(file);
            event.target.value = '';
          }}
        />
      </div>

      <h2 className="mb-2 text-xs tracking-widest text-(--dim)">DOCUMENTS</h2>
      <ul className="mb-8 divide-y divide-(--dim) border-y border-(--dim)">
        {documents.map((document) => (
          <li key={document.id} className="flex items-center gap-3 py-2 text-sm">
            <button
              type="button"
              onClick={() => onOpen(document)}
              className="flex-1 text-left text-(--fg) hover:underline"
            >
              {document.title}
            </button>
            <span className="text-xs text-(--dim)">{formatDate(document.updatedAt)}</span>
            <button
              type="button"
              onClick={() => onDelete(document)}
              className="border border-(--dim) px-2 py-0.5 text-xs text-(--dim) hover:border-(--fg)"
            >
              Delete
            </button>
          </li>
        ))}
        {documents.length === 0 ? (
          <li className="py-3 text-sm text-(--dim)">No documents yet. Start a new one.</li>
        ) : null}
      </ul>

      <p data-testid="trust-note" className="-mt-5 text-xs text-(--dim)">
        {import.meta.env.MODE === 'rollback'
          ? 'Documents are stored in this browser. AI is disabled in this recovery build. Export to keep a copy.'
          : 'Documents are stored in this browser. Running an AI directive sends the text you approve to a remote service. Export to keep a copy.'}
      </p>
      <p className="mt-1 text-xs text-(--dim)">Alt+H — keyboard and dot-command reference</p>
      <p className="mb-8 text-[10px] tracking-widest text-(--dim)">
        SOME SOFTWARE HIDES A GAME. FIND THE 80s EASTER EGG.
      </p>

      <div className="flex flex-wrap gap-6 text-xs text-(--dim)">
        <div className="flex items-center gap-2">
          <span>Keyboard:</span>
          {(['compatible', 'classic'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onPreferencesChange({ keyboardMode: mode })}
              className={`border px-2 py-0.5 ${
                preferences.keyboardMode === mode ? 'border-(--fg) text-(--fg)' : 'border-(--dim)'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span>Theme:</span>
          {(['green', 'amber'] as const).map((theme) => (
            <button
              key={theme}
              type="button"
              onClick={() => onPreferencesChange({ theme })}
              className={`border px-2 py-0.5 ${
                preferences.theme === theme ? 'border-(--fg) text-(--fg)' : 'border-(--dim)'
              }`}
            >
              {theme}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
