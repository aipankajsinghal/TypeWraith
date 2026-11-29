import { describe, expect, it } from 'vitest';
import { listDirectives, directiveEntryAt } from '../../../src/commands/directives';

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

  it('finds the directive on the caret line or above a blank line', () => {
    const text = '.ai tighten\nOld paragraph.\n\nTail.';
    expect(directiveEntryAt(text, 0)).toMatchObject({ line: 1, command: '.ai' });
    expect(directiveEntryAt(text, text.indexOf('Old'))).toMatchObject({ line: 1, command: '.ai' });
    expect(directiveEntryAt(text, text.indexOf('Tail'))).toBeNull();

    const spaced = '.ai tighten\n\nOld paragraph.';
    expect(directiveEntryAt(spaced, spaced.indexOf('Old'))).toMatchObject({
      line: 1,
      command: '.ai',
    });
  });

  it('resolves the directive from any line of a multi-line target paragraph', () => {
    const text = '.ai tighten\nline one of para\nline two of para\n';
    const target = text.indexOf('line two');
    expect(directiveEntryAt(text, target)).toMatchObject({ line: 1, command: '.ai' });

    const twoParagraphs = '.ai tighten\nfirst para\n\nsecond para\n';
    expect(directiveEntryAt(twoParagraphs, twoParagraphs.indexOf('second'))).toBeNull();
  });

  it('does not leak a directive into a paragraph separated by a blank line', () => {
    const text = '.ai tighten\nfirst para\n\nsecond para\n';
    expect(directiveEntryAt(text, text.indexOf('first'))).toMatchObject({ line: 1 });
    expect(directiveEntryAt(text, text.indexOf('second'))).toBeNull();
  });

  it('ignores stale directives that belong to an earlier section', () => {
    const text = '.ai tighten\nseparate body\n\n\n\nloose paragraph\n';
    expect(directiveEntryAt(text, text.indexOf('loose'))).toBeNull();
  });
});
