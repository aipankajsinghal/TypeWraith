import { describe, expect, it } from 'vitest';
import { paragraphLinesAt } from '../../../src/editor/focus';

describe('paragraph focus (FR-011)', () => {
  it('finds the paragraph around a line', () => {
    const lines = ['first', 'still first', '', 'second', 'still second', '', ''];
    expect(paragraphLinesAt(lines, 2)).toEqual({ first: 1, last: 2 });
    expect(paragraphLinesAt(lines, 4)).toEqual({ first: 4, last: 5 });
  });

  it('treats a blank line as its own paragraph', () => {
    expect(paragraphLinesAt(['a', '', 'b'], 2)).toEqual({ first: 2, last: 2 });
  });

  it('clamps out-of-range line numbers', () => {
    expect(paragraphLinesAt(['a'], 99)).toEqual({ first: 1, last: 1 });
    expect(paragraphLinesAt(['a'], 0)).toEqual({ first: 1, last: 1 });
  });
});
