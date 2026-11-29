import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { Preferences } from './commands/registry';
import BootScreen from './components/BootScreen';
import HelpOverlay from './components/HelpOverlay';
import OpeningMenu from './components/OpeningMenu';
import { useStorage } from './hooks/useStorage';
import { clearDraft } from './storage/autosave';
import type { DocumentRecord } from './storage/db';
import { createDocument, deleteDocument } from './storage/documents';
import { findRecovery } from './storage/recovery';
import { createBackup, parseBackup, restoreBackup, serializeBackup } from './storage/backup';
import { downloadText } from './export/download';

const Editor = lazy(() => import('./components/Editor'));

type Screen = 'boot' | 'menu' | 'editor';

export default function App() {
  const { documents, preferences, refresh, savePreferences } = useStorage();
  const [screen, setScreen] = useState<Screen>('boot');
  const [active, setActive] = useState<DocumentRecord | null>(null);
  const activeRef = useRef<DocumentRecord | null>(null);
  const [dirty, setDirty] = useState(false);
  const [menuHelpOpen, setMenuHelpOpen] = useState(false);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    if (screen !== 'menu') return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.altKey && event.key.toLowerCase() === 'h') {
        event.preventDefault();
        setMenuHelpOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);

  useEffect(() => {
    document.documentElement.dataset['theme'] = preferences.theme;
  }, [preferences.theme]);

  const finishBoot = useCallback(() => setScreen('menu'), []);

  const goToMenu = useCallback(() => {
    setActive(null);
    setMenuHelpOpen(false);
    setScreen('menu');
  }, []);

  const openDocument = useCallback(async (document: DocumentRecord) => {
    const recovery = await findRecovery(document.id);
    let content = document.content;
    let startsDirty = false;

    if (recovery) {
      const timestamp = new Date(recovery.draft.updatedAt).toLocaleString();
      if (window.confirm(`Recover unsaved changes from ${timestamp}?`)) {
        content = recovery.draft.content;
        startsDirty = true;
      }
    }

    setActive({ ...document, content });
    setDirty(startsDirty);
    setScreen('editor');
  }, []);

  const startNew = useCallback(async () => {
    const document = await createDocument();
    setActive(document);
    setDirty(true);
    setScreen('editor');
    void refresh();
  }, [refresh]);

  const importDocument = useCallback(
    async (name: string, content: string) => {
      const document = await createDocument(content, name);
      setActive(document);
      setDirty(true);
      setScreen('editor');
      void refresh();
    },
    [refresh],
  );

  const removeDocument = useCallback(
    async (document: DocumentRecord) => {
      if (!window.confirm(`Delete "${document.title}"?`)) return;
      await deleteDocument(document.id);
      void refresh();
    },
    [refresh],
  );

  const downloadBackup = useCallback(async () => {
    const backup = await createBackup();
    const date = new Date(backup.exportedAt).toISOString().slice(0, 10);
    downloadText(`typewraith-backup-${date}.json`, serializeBackup(backup), 'application/json');
  }, []);

  const importBackup = useCallback(
    async (file: File) => {
      try {
        const backup = parseBackup(await file.text());
        if (
          !window.confirm(
            `Import ${backup.documents.length} document(s)? Matching documents are replaced; other local documents are kept.`,
          )
        ) {
          return;
        }
        const counts = await restoreBackup(backup);
        await refresh();
        window.alert(`Imported ${counts.documents} document(s).`);
      } catch (error) {
        window.alert(error instanceof Error ? error.message : 'Could not import that backup.');
      }
    },
    [refresh],
  );

  const changePreferences = useCallback(
    (partial: Partial<Preferences>) => {
      void savePreferences(partial);
    },
    [savePreferences],
  );

  const handleSaved = useCallback(
    (updated: DocumentRecord) => {
      setActive(updated);
      setDirty(false);
      void refresh();
    },
    [refresh],
  );

  const handleSaveDone = useCallback(() => {
    goToMenu();
    void refresh();
  }, [goToMenu, refresh]);

  const handleQuit = useCallback(async () => {
    const current = activeRef.current;
    if (current) await clearDraft(current.id);
    goToMenu();
    void refresh();
  }, [goToMenu, refresh]);

  const quitActive = useCallback(() => {
    void handleQuit();
  }, [handleQuit]);

  if (screen === 'boot') {
    return <BootScreen onDone={finishBoot} />;
  }

  return (
    <main className="flex min-h-screen flex-col bg-(--bg) font-mono text-(--fg)">
      <header className="flex items-center justify-between border-b border-(--dim) px-4 py-2">
        <h1 data-testid="title" className="text-lg tracking-[0.3em]">
          TypeWraith
        </h1>
        <div className="flex items-center gap-3 text-xs text-(--dim)">
          <span className="hidden tracking-widest sm:inline">Some software refuses to die.</span>
          <button
            type="button"
            onClick={() =>
              void savePreferences({ theme: preferences.theme === 'green' ? 'amber' : 'green' })
            }
            className="border border-(--dim) px-2 py-0.5 hover:border-(--fg) hover:text-(--fg)"
          >
            Theme: {preferences.theme}
          </button>
        </div>
      </header>

      {screen === 'menu' ? (
        <OpeningMenu
          documents={documents}
          preferences={preferences}
          onNew={() => void startNew()}
          onOpen={(document) => void openDocument(document)}
          onImport={(name, content) => void importDocument(name, content)}
          onDelete={(document) => void removeDocument(document)}
          onPreferencesChange={changePreferences}
          onBackup={() => void downloadBackup()}
          onImportBackup={(file) => void importBackup(file)}
        />
      ) : null}

      {screen === 'menu' && menuHelpOpen ? (
        <HelpOverlay mode={preferences.keyboardMode} onClose={() => setMenuHelpOpen(false)} />
      ) : null}

      {screen === 'editor' && active ? (
        <Suspense fallback={<div className="p-4 text-xs text-(--dim)">Loading editor…</div>}>
          <Editor
            key={active.id}
            document={active}
            preferences={preferences}
            dirty={dirty}
            onPreferencesChange={changePreferences}
            onSaved={handleSaved}
            onSaveDone={handleSaveDone}
            onQuit={quitActive}
          />
        </Suspense>
      ) : null}
    </main>
  );
}
