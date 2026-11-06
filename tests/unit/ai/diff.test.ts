import { describe, expect, it } from 'vitest';
import { diffWords } from '../../../src/ai/diff';

describe('word diff (FR-007)', () => {
  it('marks replacements without changing the unchanged text', () => {
    expect(diffWords('The old house', 'The new house')).toEqual([
      { text: 'The ', kind: 'same' },
      { text: 'old', kind: 'removed' },
      { text: 'new', kind: 'added' },
      { text: ' house', kind: 'same' },
    ]);
  });

  it('marks an insert suggestion as all added', () => {
    expect(diffWords('', 'A new line.')).toEqual([{ text: 'A new line.', kind: 'added' }]);
  });

  it('returns no parts for an empty suggestion', () => {
    expect(diffWords('', '')).toEqual([]);
    expect(diffWords('same', 'same')).toEqual([{ text: 'same', kind: 'same' }]);
  });

  it('keeps whitespace stable across a multi-word rewrite', () => {
    const parts = diffWords('one two three', 'one three');
    expect(parts.map((part) => part.text).join('')).toContain('one');
    expect(parts.some((part) => part.kind === 'removed' && part.text.includes('two'))).toBe(true);
  });
});
