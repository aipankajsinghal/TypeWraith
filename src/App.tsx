import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import type { Preferences } from './commands/registry';
import BootScreen from './components/BootScreen';
import HelpOverlay from './components/HelpOverlay';
import OpeningMenu from './components/OpeningMenu';
import { useStorage } from './hooks/useStorage';
import { clearRecoveredDraft, declineDraft } from './storage/autosave';
import type { DocumentRecord, SessionDraftRecord } from './storage/db';
import { createDocument, deleteDocument, getDocument } from './storage/documents';
import { findRecovery } from './storage/recovery';
import { createBackup, parseBackup, restoreBackup, serializeBackup } from './storage/backup';
import { downloadText } from './export/download';

const Editor = lazy(() => import('./components/Editor'));

type Screen = 'boot' | 'menu' | 'editor';

export default function App() {
  const { documents, preferences, refresh, savePreferences } = useStorage();
  const [screen, setScreen] = useState<Screen>('boot');
  const [active, setActive] = useState<DocumentRecord | null>(null);
  const [recoveredDraft, setRecoveredDraft] = useState<SessionDraftRecord>();
  const [dirty, setDirty] = useState(false);
  const [menuHelpOpen, setMenuHelpOpen] = useState(false);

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
    setRecoveredDraft(undefined);
    setMenuHelpOpen(false);
    setScreen('menu');
  }, []);

  const openDocument = useCallback(
    async (selected: DocumentRecord) => {
      const recovery = await findRecovery(selected.id);
      const document = recovery?.document ?? (await getDocument(selected.id));
      if (!document) {
        window.alert('This document was removed elsewhere.');
        void refresh();
        return;
      }
      let content = document.content;
      let startsDirty = false;

      if (recovery) {
        const timestamp = new Date(recovery.draft.updatedAt).toLocaleString();
        const prompt = recovery.previouslyDeclined
          ? `You declined these changes from ${timestamp}. Recover them anyway?`
          : `Recover unsaved changes from ${timestamp}?`;
        if (window.confirm(prompt)) {
          if (recovery.draft.baseRev !== document.committedRev) {
            const copy = await createDocument(
              recovery.draft.content,
              `Recovered — ${document.title}`,
            );
            await clearRecoveredDraft(recovery.draft);
            setActive(copy);
            setDirty(false);
            setScreen('editor');
            void refresh();
            return;
          }
          content = recovery.draft.content;
          setRecoveredDraft(recovery.draft);
          startsDirty = true;
        } else {
          // Keep the draft for a grace period so an accidental decline is undoable.
          await declineDraft(document.id, Date.now(), recovery.draft.sessionId, recovery.draft);
        }
      }

      setActive({ ...document, content });
      setDirty(startsDirty);
      setScreen('editor');
    },
    [refresh],
  );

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
    (updated: DocumentRecord, stillDirty: boolean) => {
      setActive(updated);
      setDirty(stillDirty);
      void refresh();
    },
    [refresh],
  );

  const handleSaveDone = useCallback(() => {
    goToMenu();
    void refresh();
  }, [goToMenu, refresh]);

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
            recoveredDraft={recoveredDraft}
            onPreferencesChange={changePreferences}
            onSaved={handleSaved}
            onSaveDone={handleSaveDone}
            onQuit={handleSaveDone}
          />
        </Suspense>
      ) : null}
    </main>
  );
}
