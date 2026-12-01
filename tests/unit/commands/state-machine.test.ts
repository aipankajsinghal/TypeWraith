import { describe, expect, it } from 'vitest';
import { resolveBindings, type KeyboardMode } from '../../../src/commands/keymap';
import { KeySequenceMachine } from '../../../src/commands/state-machine';

type ModeName = Exclude<KeyboardMode, 'both'>;

function createMachine(
  mode: ModeName = 'classic',
  clock: () => number = () => 0,
): KeySequenceMachine {
  return new KeySequenceMachine(resolveBindings(mode), clock);
}

describe('KeySequenceMachine', () => {
  it('resolves the diamond keys and leaves arrows to the editor (FR-001)', () => {
    expect(createMachine().feed({ key: 'e', ctrlKey: true })).toEqual({
      kind: 'command',
      id: 'cursorUp',
    });
    expect(createMachine().feed({ key: 'x', ctrlKey: true })).toEqual({
      kind: 'command',
      id: 'cursorDown',
    });
    // Arrows are unbound so CodeMirror can move by visual row (wrap-aware).
    expect(createMachine().feed({ key: 'ArrowUp' })).toEqual({ kind: 'none' });
    expect(createMachine().feed({ key: 'ArrowDown' })).toEqual({ kind: 'none' });
  });

  it('resolves page motion per mode (FR-001-AC-7, FR-001-AC-8)', () => {
    expect(createMachine('classic').feed({ key: 'r', ctrlKey: true })).toEqual({
      kind: 'command',
      id: 'pageUp',
    });
    expect(createMachine('compatible').feed({ key: 'r', altKey: true })).toEqual({
      kind: 'command',
      id: 'pageUp',
    });
    expect(createMachine('compatible').feed({ key: 'r', ctrlKey: true })).toEqual({ kind: 'none' });
  });

  it('resolves ^K block and file sequences (FR-004, FR-005)', () => {
    const machine = createMachine();
    expect(machine.feed({ key: 'k', ctrlKey: true })).toMatchObject({ kind: 'pending' });
    expect(machine.feed({ key: 'b' })).toEqual({ kind: 'command', id: 'blockBegin' });

    expect(machine.feed({ key: 'k', ctrlKey: true })).toMatchObject({ kind: 'pending' });
    expect(machine.feed({ key: 's' })).toEqual({ kind: 'command', id: 'save' });

    expect(machine.feed({ key: 'k', ctrlKey: true })).toMatchObject({ kind: 'pending' });
    expect(machine.feed({ key: 'g' })).toEqual({ kind: 'command', id: 'ghostAccept' });
  });

  it('resolves ^Q and ^O sequences (FR-002, FR-006-AC-4)', () => {
    const machine = createMachine();
    expect(machine.feed({ key: 'q', ctrlKey: true })).toMatchObject({ kind: 'pending' });
    expect(machine.feed({ key: 's' })).toEqual({ kind: 'command', id: 'lineStart' });

    expect(machine.feed({ key: 'q', ctrlKey: true })).toMatchObject({ kind: 'pending' });
    expect(machine.feed({ key: 'u' })).toEqual({ kind: 'command', id: 'redo' });

    expect(machine.feed({ key: 'o', ctrlKey: true })).toMatchObject({ kind: 'pending' });
    expect(machine.feed({ key: 'a' })).toEqual({ kind: 'command', id: 'aiRun' });
  });

  it('resolves Compatible prefixes and Insert (FR-008)', () => {
    const machine = createMachine('compatible');
    expect(machine.feed({ key: 'k', altKey: true })).toMatchObject({ kind: 'pending' });
    expect(machine.feed({ key: 'g' })).toEqual({ kind: 'command', id: 'ghostAccept' });

    expect(machine.feed({ key: 'Insert' })).toEqual({
      kind: 'command',
      id: 'overwriteToggle',
    });
  });

  it('never resolves Ctrl+V', () => {
    expect(createMachine().feed({ key: 'v', ctrlKey: true })).toEqual({ kind: 'none' });
  });

  it('maps a bare Escape to AI reject, but clears a pending prefix first', () => {
    expect(createMachine().feed({ key: 'Escape' })).toEqual({ kind: 'command', id: 'aiReject' });

    const machine = createMachine();
    machine.feed({ key: 'k', ctrlKey: true });
    expect(machine.feed({ key: 'Escape' })).toEqual({ kind: 'reset' });
    expect(machine.isPending()).toBe(false);
  });

  it('drops an unknown follow-up key and clears the prefix', () => {
    const machine = createMachine();
    machine.feed({ key: 'k', ctrlKey: true });
    expect(machine.feed({ key: 'z' })).toEqual({ kind: 'cancelled' });
    expect(machine.isPending()).toBe(false);
  });

  it('shows the prefix menu once, after the delay (FR-009-AC-3)', () => {
    let now = 1_000;
    const machine = createMachine('classic', () => now);

    expect(machine.feed({ key: 'k', ctrlKey: true })).toEqual({
      kind: 'pending',
      prefix: '^K',
      expiresAt: 1_600,
    });

    now = 1_599;
    expect(machine.tick()).toEqual({ kind: 'none' });

    now = 1_600;
    expect(machine.tick()).toEqual({ kind: 'menu', prefix: '^K' });
    expect(machine.tick()).toEqual({ kind: 'none' });
  });

  it('ignores modifier-only keydowns', () => {
    expect(createMachine().feed({ key: 'Shift', shiftKey: true })).toEqual({ kind: 'none' });
    expect(createMachine().feed({ key: 'Control', ctrlKey: true })).toEqual({ kind: 'none' });
  });

  it('expires a stale prefix instead of eating the next keystroke (FR-009-AC-4)', () => {
    let now = 1_000;
    const machine = createMachine('classic', () => now);

    expect(machine.feed({ key: 'o', ctrlKey: true })).toMatchObject({ kind: 'pending' });
    now = 1_000 + 3_001;

    expect(machine.feed({ key: 'a' })).toEqual({ kind: 'none' });
    expect(machine.isPending()).toBe(false);
    expect(machine.tick()).toEqual({ kind: 'none' });
  });

  it('keeps a fresh prefix working', () => {
    let now = 1_000;
    const machine = createMachine('classic', () => now);

    machine.feed({ key: 'o', ctrlKey: true });
    now = 1_000 + 3_000;
    expect(machine.feed({ key: 'a' })).toEqual({ kind: 'command', id: 'aiRun' });
  });

  it('drops a stale prefix without reporting a menu', () => {
    let now = 1_000;
    const machine = createMachine('classic', () => now);

    machine.feed({ key: 'k', ctrlKey: true });
    now = 1_000 + 3_001;

    expect(machine.tick()).toEqual({ kind: 'none' });
    expect(machine.isPending()).toBe(false);
  });
});
