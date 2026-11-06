export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.persist) return false;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export function isQuotaError(error: unknown): boolean {
  return (
    (typeof DOMException !== 'undefined' &&
      error instanceof DOMException &&
      (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')) ||
    (error instanceof Error && /quota/i.test(error.name + error.message))
  );
}

export function storageErrorMessage(error: unknown): string {
  return isQuotaError(error)
    ? 'Browser storage is full. Export this document before making more changes.'
    : 'Could not write to browser storage.';
}
