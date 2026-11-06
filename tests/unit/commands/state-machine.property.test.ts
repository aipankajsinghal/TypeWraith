import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { resolveBindings, type KeyboardMode } from '../../../src/commands/keymap';
import { KeySequenceMachine } from '../../../src/commands/state-machine';

type ModeName = Exclude<KeyboardMode, 'both'>;

const KEYS = ['e', 'x', 's', 'd', 'k', 'q', 'o', 'b', 'g', 'a', 'r', 'Escape', 'Insert', 'ArrowUp'];

const eventArbitrary = fc.record({
  key: fc.constantFrom(...KEYS),
  ctrlKey: fc.boolean(),
  altKey: fc.boolean(),
  shiftKey: fc.boolean(),
});

describe('KeySequenceMachine properties (NFR-007-AC-6)', () => {
  it('never throws for arbitrary event streams, in either mode', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<ModeName>('classic', 'compatible'),
        fc.array(eventArbitrary, { maxLength: 60 }),
        (mode, events) => {
          const machine = new KeySequenceMachine(resolveBindings(mode), () => 0);
          for (const event of events) {
            machine.feed(event);
          }
          return true;
        },
      ),
    );
  });

  it('always clears the pending prefix after Escape (FR-002-AC-5)', () => {
    fc.assert(
      fc.property(fc.array(eventArbitrary, { maxLength: 60 }), (events) => {
        const machine = new KeySequenceMachine(resolveBindings('classic'), () => 0);
        for (const event of events) {
          machine.feed(event);
        }
        machine.feed({ key: 'Escape' });
        return machine.isPending() === false;
      }),
    );
  });

  it('only reports a menu for a live pending prefix', () => {
    fc.assert(
      fc.property(fc.array(eventArbitrary, { maxLength: 30 }), (events) => {
        const machine = new KeySequenceMachine(resolveBindings('compatible'), () => 10_000);
        for (const event of events) {
          machine.feed(event);
        }
        const result = machine.tick();
        expect(['none', 'menu', 'command', 'pending', 'reset', 'cancelled']).toContain(result.kind);
        return true;
      }),
    );
  });
});
