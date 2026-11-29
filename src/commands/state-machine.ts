import {
  comboFor,
  findBinding,
  formatCombo,
  isPrefix,
  PREFIX_DELAY_MS,
  PREFIX_EXPIRY_MS,
  type KeyEventLike,
  type ResolvedBinding,
} from './keymap';

export type MachineResult =
  | { kind: 'command'; id: string }
  | { kind: 'pending'; prefix: string; expiresAt: number }
  | { kind: 'menu'; prefix: string }
  | { kind: 'reset' }
  | { kind: 'cancelled' }
  | { kind: 'none' };

interface PendingState {
  combos: string[];
  startedAt: number;
  menuShown: boolean;
}

const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock']);

function prefixLabel(combos: readonly string[]): string {
  const first = combos[0];
  return first ? formatCombo(first) : '';
}

export class KeySequenceMachine {
  private pendingState: PendingState | null = null;

  constructor(
    private readonly bindings: readonly ResolvedBinding[],
    private readonly clock: () => number = () => Date.now(),
    private readonly delayMs: number = PREFIX_DELAY_MS,
  ) {}

  feed(event: KeyEventLike): MachineResult {
    if (MODIFIER_KEYS.has(event.key)) {
      return { kind: 'none' };
    }

    const combo = comboFor(event);

    if (this.pendingState) {
      // A prefix left hanging must not turn later prose into a command.
      if (this.clock() - this.pendingState.startedAt > PREFIX_EXPIRY_MS) {
        this.pendingState = null;
      } else {
        if (combo === 'escape') {
          this.pendingState = null;
          return { kind: 'reset' };
        }

        const next = [...this.pendingState.combos, combo];
        const exact = findBinding(this.bindings, next);
        if (exact) {
          this.pendingState = null;
          return { kind: 'command', id: exact.id };
        }

        if (isPrefix(this.bindings, next)) {
          this.pendingState = { ...this.pendingState, combos: next };
          return {
            kind: 'pending',
            prefix: prefixLabel(this.pendingState.combos),
            expiresAt: this.pendingState.startedAt + this.delayMs,
          };
        }

        this.pendingState = null;
        return { kind: 'cancelled' };
      }
    }

    const exact = findBinding(this.bindings, [combo]);
    if (exact) {
      return { kind: 'command', id: exact.id };
    }

    if (isPrefix(this.bindings, [combo])) {
      const startedAt = this.clock();
      this.pendingState = { combos: [combo], startedAt, menuShown: false };
      return {
        kind: 'pending',
        prefix: prefixLabel([combo]),
        expiresAt: startedAt + this.delayMs,
      };
    }

    return { kind: 'none' };
  }

  /** Call when the pending timer fires; returns the menu once per pending prefix. */
  tick(): MachineResult {
    if (!this.pendingState) {
      return { kind: 'none' };
    }

    if (this.clock() - this.pendingState.startedAt > PREFIX_EXPIRY_MS) {
      this.pendingState = null;
      return { kind: 'none' };
    }

    if (this.pendingState.menuShown) {
      return { kind: 'none' };
    }

    if (this.clock() - this.pendingState.startedAt < this.delayMs) {
      return { kind: 'none' };
    }

    this.pendingState = { ...this.pendingState, menuShown: true };
    return { kind: 'menu', prefix: prefixLabel(this.pendingState.combos) };
  }

  reset(): void {
    this.pendingState = null;
  }

  isPending(): boolean {
    return this.pendingState !== null;
  }

  pendingCombos(): string[] {
    return this.pendingState ? [...this.pendingState.combos] : [];
  }
}
