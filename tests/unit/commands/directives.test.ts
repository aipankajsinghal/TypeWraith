import { describe, expect, it } from 'vitest';
import { listDirectives } from '../../../src/commands/directives';

describe('directive outline (FR-006)', () => {
  it('lists AI and ghost directives in document order', () => {
    const text = '.ai tighten\nOld paragraph.\n\n.ghost 40\n';
    const entries = listDirectives(text);
    expect(entries).toHaveLength(2);
    expect(entries[0]).toMatchObject({
      line: 1,
      command: '.ai',
      label: 'tighten',
      target: 'Old paragraph.',
    });
    expect(entries[1]).toMatchObject({
      line: 4,
      command: '.ghost',
      label: 'continue 40 words',
      target: 'Old paragraph.',
    });
    expect(entries[0]?.from).toBe(0);
    expect(entries[1]?.from).toBe(text.indexOf('.ghost'));
  });

  it('reports a missing target and ignores unknown dot lines', () => {
    const entries = listDirectives('.ai tighten\n\n.mystery\n');
    expect(entries).toHaveLength(1);
    expect(entries[0]?.target).toBe('No following paragraph');
  });

  it('uses the start-of-document label when a ghost has no prose yet', () => {
    const entries = listDirectives('.ghost 20\n');
    expect(entries[0]?.target).toBe('Start of document');
  });
});
