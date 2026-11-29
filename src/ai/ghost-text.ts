import type { AiDirectiveType } from './types';

export type GhostPhase = 'idle' | 'requested' | 'streaming' | 'ready' | 'error';

export interface GhostRequest {
  requestId: string;
  type: AiDirectiveType;
  from: number;
  to: number;
  instruction: string;
  originalText: string;
  docChangeSeq: number;
}

export interface GhostSnapshot {
  phase: GhostPhase;
  request: GhostRequest | null;
  text: string;
  error?: string;
}

export interface GhostAcceptance {
  request: GhostRequest;
  text: string;
}

/** Pure suggestion lifecycle. No DOM and no network. */
export class GhostController {
  private phase: GhostPhase = 'idle';
  private request: GhostRequest | null = null;
  private text = '';
  private error: string | undefined;

  get snapshot(): GhostSnapshot {
    return {
      phase: this.phase,
      request: this.request ? { ...this.request } : null,
      text: this.text,
      ...(this.error ? { error: this.error } : {}),
    };
  }

  get isActive(): boolean {
    return this.phase !== 'idle' && this.phase !== 'error';
  }

  begin(request: GhostRequest): boolean {
    // A failed request must not block the next one; retry starts from `error`.
    if (this.phase !== 'idle' && this.phase !== 'error') return false;
    this.phase = 'requested';
    this.request = { ...request };
    this.text = '';
    this.error = undefined;
    return true;
  }

  append(chunk: string): void {
    if (this.phase !== 'requested' && this.phase !== 'streaming') return;
    this.phase = 'streaming';
    this.text += chunk;
  }

  finish(): void {
    if (this.phase === 'requested' || this.phase === 'streaming') {
      this.phase = 'ready';
    }
  }

  fail(message: string): void {
    if (this.phase === 'idle') return;
    this.phase = 'error';
    this.error = message;
  }

  cancel(): void {
    this.phase = 'idle';
    this.request = null;
    this.text = '';
    this.error = undefined;
  }

  accept(): GhostAcceptance | null {
    if (this.phase !== 'ready' || !this.request) return null;
    const acceptance = { request: { ...this.request }, text: this.text };
    this.cancel();
    return acceptance;
  }

  isStale(docChangeSeq: number): boolean {
    return this.request !== null && this.request.docChangeSeq !== docChangeSeq;
  }

  invalidateIfStale(docChangeSeq: number): boolean {
    if (this.isActive && this.isStale(docChangeSeq)) {
      this.cancel();
      return true;
    }
    return false;
  }
}
