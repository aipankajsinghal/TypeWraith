import fc from 'fast-check';
import { describe, it } from 'vitest';

describe('property-based harness (NFR-007-AC-6)', () => {
  it('reversing a string twice returns the original, including emoji and combining marks', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'binary' }), (text) => {
        const reversed = Array.from(text).reverse().join('');
        const restored = Array.from(reversed).reverse().join('');
        return restored === text;
      }),
    );
  });
});
