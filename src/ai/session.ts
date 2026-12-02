import { streamAi } from './client';
import { GhostController, ghostInsertion, type GhostPhase, type GhostRequest } from './ghost-text';
import type { AiRequest } from './types';

export interface AiRunPayload {
  directive: 'ai' | 'ghost';
  instruction: string;
  type: 'replace' | 'insert';
  from: number;
  to: number;
  originalText: string;
  context?: string;
  words?: number;
}

export interface GhostCard {
  original: string;
  suggestion: string;
  type: 'replace' | 'insert';
}

export interface AiSessionState {
  phase: GhostPhase;
  card: GhostCard | null;
  message: string | null;
}

/**
 * Everything the session needs from the editor, expressed as ports so the
 * lifecycle can be driven by tests without a DOM, React, or CodeMirror.
 */
export interface AiSessionPorts {
  docText(): string;
  docVersion(): number;
  /** Show or clear the ghost decoration. */
  setGhost(
    decoration: {
      from: number;
      to: number;
      text: string;
      type: 'replace' | 'insert';
    } | null,
  ): void;
  /** Apply an accepted suggestion as one undoable change. */
  applyChange(change: { from: number; to: number; insert: string }, caret: number): void;
  emit(state: AiSessionState): void;
  /** Injected so tests can avoid the network. */
  stream?: typeof streamAi;
  /** Now-ms, injected for timeouts. */
  now?(): number;
}

export function buildAiRequest(payload: AiRunPayload): AiRequest {
  const source = payload.directive === 'ghost' ? (payload.context ?? '') : payload.originalText;
  return {
    directive: payload.directive,
    instruction: payload.instruction,
    text: source.trim() === '' ? '(empty document)' : source,
    type: payload.type,
    words: payload.words,
  };
}

/** No delta for this long aborts the request instead of hanging forever. */
export const AI_IDLE_TIMEOUT_MS = 30_000;

export class AiSession {
  private readonly ghost = new GhostController();
  private abort: AbortController | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private state: AiSessionState = { phase: 'idle', card: null, message: null };

  constructor(private readonly ports: AiSessionPorts) {}

  get snapshot(): AiSessionState {
    return { ...this.state };
  }

  private emit(patch: Partial<AiSessionState>): void {
    this.state = { ...this.state, ...patch };
    this.ports.emit(this.snapshot);
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private armIdleTimer(controller: AbortController): void {
    this.clearTimer();
    this.timer = setTimeout(() => {
      if (controller.signal.aborted) return;
      controller.abort();
      this.abort = null;
      this.ghost.fail('The AI request timed out.');
      this.ports.setGhost(null);
      this.emit({ phase: 'error', card: null, message: 'AI error: the request timed out.' });
    }, AI_IDLE_TIMEOUT_MS);
  }

  /** Starts a request, or reports why it cannot start. */
  start(payload: AiRunPayload): void {
    const view = { text: this.ports.docText(), version: this.ports.docVersion() };
    const request: GhostRequest = {
      requestId: crypto.randomUUID(),
      type: payload.type,
      from: payload.from,
      to: payload.to,
      instruction: payload.instruction,
      originalText: payload.originalText,
      docChangeSeq: view.version,
    };

    if (!this.ghost.begin(request)) {
      this.emit({ message: 'AI request already in progress' });
      return;
    }

    const controller = new AbortController();
    this.abort = controller;
    this.emit({
      phase: 'requested',
      card: { original: payload.originalText, suggestion: '', type: payload.type },
      message: 'AI: requesting…',
    });
    this.armIdleTimer(controller);

    const request_ = buildAiRequest(payload);
    const stream = this.ports.stream ?? streamAi;

    void stream(request_, {
      signal: controller.signal,
      onDelta: (text) => {
        if (this.abort !== controller || controller.signal.aborted) return;
        this.ghost.append(text);
        const snapshot = this.ghost.snapshot;
        const live = snapshot.request;
        if (live) {
          this.ports.setGhost({
            from: live.from,
            to: live.to,
            text: snapshot.text,
            type: live.type,
          });
          this.armIdleTimer(controller);
          this.emit({
            phase: 'streaming',
            card: {
              original: live.originalText,
              suggestion: snapshot.text,
              type: live.type,
            },
            message: 'AI: streaming…',
          });
        }
      },
    })
      .then(() => {
        if (controller.signal.aborted) return;
        this.clearTimer();
        this.ghost.finish();
        const phase = this.ghost.snapshot.phase;
        if (phase === 'error') {
          this.ports.setGhost(null);
          this.emit({
            phase: 'error',
            card: null,
            message: `AI error: ${this.ghost.snapshot.error ?? 'no suggestion'}`,
          });
          return;
        }
        this.emit({ phase, message: 'AI: ready — accept or Esc' });
      })
      .catch((error: unknown) => {
        if (this.abort !== controller || controller.signal.aborted) return;
        this.clearTimer();
        const message = error instanceof Error ? error.message : String(error);
        this.ghost.fail(message);
        this.ports.setGhost(null);
        this.emit({ phase: 'error', card: null, message: `AI error: ${message}` });
      });
  }

  /** Escape with nothing pending stays silent; it must not claim a rejection. */
  reject(): void {
    if (this.ghost.snapshot.phase === 'idle') return;
    const wasActive = this.ghost.isActive;

    this.clearTimer();
    this.abort?.abort();
    this.abort = null;
    this.ghost.cancel();
    this.ports.setGhost(null);
    this.emit({
      phase: 'idle',
      card: null,
      message: wasActive ? 'AI suggestion rejected' : this.state.message,
    });
  }

  accept(undoLabel?: string): void {
    const acceptance = this.ghost.accept();
    if (!acceptance) {
      this.emit({ message: 'No AI suggestion to accept' });
      return;
    }

    this.clearTimer();
    this.abort?.abort();
    this.abort = null;
    this.ports.setGhost(null);

    const { request, text } = acceptance;
    const insertion =
      request.type === 'insert'
        ? ghostInsertion(this.ports.docText(), request.from, text)
        : { insert: text, caret: request.from + text.length };

    this.ports.applyChange(
      {
        from: request.from,
        to: request.type === 'insert' ? request.from : request.to,
        insert: insertion.insert,
      },
      insertion.caret,
    );
    this.emit({
      phase: 'idle',
      card: null,
      message: undoLabel ? `AI accepted — ${undoLabel} to undo` : 'AI accepted',
    });
  }

  /** Called on every document change; drops a suggestion the edit invalidated. */
  invalidateIfStale(docVersion: number): void {
    if (!this.ghost.invalidateIfStale(docVersion)) return;
    this.clearTimer();
    this.abort?.abort();
    this.abort = null;
    this.ports.setGhost(null);
    this.emit({
      phase: 'idle',
      card: null,
      message: 'Suggestion is stale; run the directive again',
    });
  }

  /** Aborts everything without touching the document. */
  dispose(): void {
    this.clearTimer();
    this.abort?.abort();
    this.abort = null;
    this.ghost.cancel();
  }
}
