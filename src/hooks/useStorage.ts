import { useCallback, useEffect, useState } from 'react';
import type { Preferences } from '../commands/registry';
import type { DocumentRecord } from '../storage/db';
import { pruneDeclinedDrafts } from '../storage/autosave';
import { listDocuments } from '../storage/documents';
import { DEFAULT_PREFERENCES, getPreferences, updatePreferences } from '../storage/preferences';
import { requestPersistentStorage } from '../storage/persist';

export function useStorage() {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    const [loadedDocuments, loadedPreferences] = await Promise.all([
      listDocuments(),
      getPreferences(),
    ]);
    setDocuments(loadedDocuments);
    setPreferences(loadedPreferences);
  }, []);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      // Declined drafts are only kept as an undo window; drop expired ones on load.
      await pruneDeclinedDrafts().catch(() => 0);
      const [loadedDocuments, loadedPreferences] = await Promise.all([
        listDocuments(),
        getPreferences(),
      ]);
      if (cancelled) return;
      setDocuments(loadedDocuments);
      setPreferences(loadedPreferences);
      setReady(true);
      void requestPersistentStorage();
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const savePreferences = useCallback(async (partial: Partial<Preferences>) => {
    const next = await updatePreferences(partial);
    setPreferences(next);
    return next;
  }, []);

  return { documents, preferences, ready, refresh, savePreferences };
}
