import { describe, expect, it } from 'vitest';
import { completeDot } from '../../../src/commands/dot-completions';

describe('dot-command completion (FR-006)', () => {
  it('offers every command after a leading dot', () => {
    const result = completeDot('.', 1);
    expect(result?.from).toBe(0);
    expect(result?.to).toBe(1);
    expect(result?.options.map((option) => option.label)).toEqual([
      '.ai',
      '.ghost',
      '.pa',
      '.he',
      '.fo',
      '.lm',
      '.rm',
      '.cp',
    ]);
  });

  it('filters command names by what has been typed', () => {
    expect(completeDot('.a', 2)?.options.map((option) => option.label)).toEqual(['.ai']);
    expect(completeDot('.g', 2)?.options.map((option) => option.label)).toEqual(['.ghost']);
  });

  it('offers AI instructions after .ai', () => {
    const result = completeDot('.ai ', 4);
    expect(result?.from).toBe(4);
    expect(result?.options.map((option) => option.label)).toEqual([
      'tighten',
      'proofread',
      'summarize',
      'translate',
      'tone',
    ]);
  });

  it('filters instructions and replaces only the typed word', () => {
    const result = completeDot('.ai t', 5);
    expect(result?.from).toBe(4);
    expect(result?.to).toBe(5);
    expect(result?.options.map((option) => option.label)).toEqual(['tighten', 'translate', 'tone']);
    expect(completeDot('.ai ti', 6)?.options.map((option) => option.label)).toEqual(['tighten']);
  });

  it('does not complete off a dot line or after a completed directive', () => {
    expect(completeDot('text', 4)).toBeNull();
    expect(completeDot('.ghost ', 7)).toBeNull();
    expect(completeDot('.ai tighten more', 16)).toBeNull();
  });
});
