import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { GhostController, type GhostRequest } from '../../../src/ai/ghost-text';

const PHASES = ['idle', 'requested', 'streaming', 'ready', 'error'];

function request(seq: number): GhostRequest {
  return {
    requestId: 'r',
    type: 'replace',
    from: 0,
    to: 1,
    instruction: 'tighten',
    originalText: 'a',
    docChangeSeq: seq,
  };
}

describe('GhostController properties (NFR-007-AC-6)', () => {
  it('stays in a valid phase for arbitrary event sequences', () => {
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom('begin', 'append', 'finish', 'fail', 'cancel', 'accept'), {
          maxLength: 50,
        }),
        (operations) => {
          const ghost = new GhostController();
          for (const operation of operations) {
            if (operation === 'begin') ghost.begin(request(1));
            if (operation === 'append') ghost.append('x');
            if (operation === 'finish') ghost.finish();
            if (operation === 'fail') ghost.fail('e');
            if (operation === 'cancel') ghost.cancel();
            if (operation === 'accept') ghost.accept();

            const snapshot = ghost.snapshot;
            if (!PHASES.includes(snapshot.phase)) return false;
            if (snapshot.phase === 'ready' && snapshot.request === null) return false;
          }
          return true;
        },
      ),
    );
  });

  it('never allows two requests in flight', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 10_000 }), (seq) => {
        const ghost = new GhostController();
        expect(ghost.begin(request(seq))).toBe(true);
        return ghost.begin(request(seq + 1)) === false;
      }),
    );
  });

  it('keeps active ranges in bounds and invalidates any document change (T-M4-19)', () => {
    fc.assert(
      fc.property(
        fc.string({ unit: 'binary' }),
        fc.nat(200),
        fc.nat(200),
        fc.nat(10_000),
        (text, a, b, seq) => {
          const length = text.length;
          const from = Math.min(a, b) % (length + 1);
          const to = from + (Math.max(a, b) % (length - from + 1));
          const ghost = new GhostController();
          ghost.begin({
            requestId: 'r',
            type: 'replace',
            from,
            to,
            instruction: 'tighten',
            originalText: text.slice(from, to),
            docChangeSeq: seq,
          });
          ghost.append('partial');

          const snapshot = ghost.snapshot;
          const inBounds = snapshot.request !== null && from >= 0 && to <= length;
          const invalidated = ghost.invalidateIfStale(seq + 1);
          return inBounds && invalidated && ghost.snapshot.phase === 'idle';
        },
      ),
    );
  });
});
