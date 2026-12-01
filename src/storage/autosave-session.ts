export interface AutosavePorts {
  docId: string;
  /** Current document text, read at write time. */
  text(): string;
  /** The committed revision the draft is based on. */
  baseRev(): number;
  saveDraft(docId: string, content: string, baseRev: number): Promise<unknown>;
  createSnapshot(docId: string, content: string): Promise<unknown>;
  /** Called when a scheduled draft write begins, so the caller can clear `dirty`. */
  onError?(error: unknown): void;
  now?(): number;
}

export const DRAFT_DELAY_MS = 5_000;
export const SNAPSHOT_INTERVAL_MS = 120_000;

/**
 * Owns the two timers that used to live inside an effect closure in Editor.tsx.
 * Extracted so the save/autosave interactions can be tested with fake timers
 * instead of a browser.
 */
export class AutosaveSession {
  private draftTimer: ReturnType<typeof setTimeout> | null = null;
  private snapshotTimer: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly ports: AutosavePorts) {}

  /** Called on every document change. */
  scheduleDraft(): void {
    if (this.draftTimer !== null) clearTimeout(this.draftTimer);
    this.draftTimer = setTimeout(() => {
      this.draftTimer = null;
      void this.writeDraft();
    }, DRAFT_DELAY_MS);
  }

  /**
   * Writes a draft immediately. Used when the page is being hidden, where a
   * pending timer would never fire.
   */
  flushDraft(): Promise<unknown> {
    if (this.draftTimer !== null) {
      clearTimeout(this.draftTimer);
      this.draftTimer = null;
    }
    return this.writeDraft();
  }

  private writeDraft(): Promise<unknown> {
    return Promise.resolve(
      this.ports.saveDraft(this.ports.docId, this.ports.text(), this.ports.baseRev()),
    ).catch((error: unknown) => {
      this.ports.onError?.(error);
    });
  }

  /**
   * A committed save must cancel any pending draft. Otherwise the timer fires
   * after the commit and leaves a draft identical to the saved text, which then
   * produces a pointless recovery prompt on the next open.
   */
  cancelPendingDraft(): void {
    if (this.draftTimer !== null) {
      clearTimeout(this.draftTimer);
      this.draftTimer = null;
    }
  }

  startSnapshots(): void {
    if (this.snapshotTimer !== null) return;
    this.snapshotTimer = setInterval(() => {
      void Promise.resolve(this.ports.createSnapshot(this.ports.docId, this.ports.text())).catch(
        () => undefined,
      );
    }, SNAPSHOT_INTERVAL_MS);
  }

  dispose(): void {
    this.cancelPendingDraft();
    if (this.snapshotTimer !== null) {
      clearInterval(this.snapshotTimer);
      this.snapshotTimer = null;
    }
  }
}
