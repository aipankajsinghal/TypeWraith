import { useCallback, useEffect, useState } from 'react';
import type { Preferences } from '../commands/registry';
import type { DocumentRecord } from '../storage/db';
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
