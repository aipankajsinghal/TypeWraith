import fc from 'fast-check';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  graphemeColumn,
  graphemeLength,
  graphemes,
  nextGraphemeEnd,
  previousGraphemeStart,
} from '../../../src/utils/unicode';

describe('unicode helpers (FR-009-AC-6)', () => {
  it('counts grapheme clusters, not code units', () => {
    expect(graphemeLength('a\u0301')).toBe(1);
    expect(graphemeLength('👨‍👩‍👧‍👦')).toBe(1);
    expect(graphemeLength('a😀b')).toBe(3);
    expect(graphemes('a😀b')).toEqual(['a', '😀', 'b']);
  });

  it('moves by grapheme boundaries', () => {
    expect(nextGraphemeEnd('a😀b', 1)).toBe(3);
    expect(nextGraphemeEnd('a\u0301b', 0)).toBe(2);
    expect(previousGraphemeStart('a😀b', 3)).toBe(1);
    expect(previousGraphemeStart('a\u0301b', 3)).toBe(2);
  });

  it('reports one-based grapheme columns', () => {
    expect(graphemeColumn('a\u0301b', 0)).toBe(1);
    expect(graphemeColumn('a\u0301b', 2)).toBe(2);
    expect(graphemeColumn('a\u0301b', 3)).toBe(3);
    expect(graphemeColumn('नमस्ते', 0)).toBe(1);
  });

  it('handles the Hindi fixture without exceeding code points', () => {
    const hindi = readFileSync('tests/fixtures/unicode/hindi.txt', 'utf8');
    expect(graphemeLength(hindi)).toBeLessThanOrEqual(Array.from(hindi).length);
    expect(graphemeColumn(hindi, hindi.length)).toBeGreaterThan(1);
  });

  it('counts columns at grapheme boundaries without exceeding code points', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'grapheme' }), (text) => {
        if (graphemeLength(text) > Array.from(text).length) return false;

        let offset = 0;
        let expected = 1;
        for (const part of graphemes(text)) {
          if (graphemeColumn(text, offset) !== expected) return false;
          offset += part.length;
          expected += 1;
        }
        return graphemeColumn(text, offset) === expected;
      }),
    );
  });
});
