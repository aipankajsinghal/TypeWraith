import fc from 'fast-check';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  isRecognized,
  parseDocument,
  parseLine,
  registeredDotHandlers,
  registerDotHandler,
  resolveAiTarget,
  resolveGhostInsertion,
} from '../../../src/commands/dot-parser';
import { exportSource } from '../../../src/export/markdown';

describe('dot parser', () => {
  it('parses classic commands (FR-006-AC-2)', () => {
    expect(parseLine('.pa', 1)).toMatchObject({ kind: 'classic', name: 'pa' });
    expect(parseLine('.he Header text', 1)).toMatchObject({
      kind: 'classic',
      name: 'he',
      param: 'Header text',
    });
    expect(parseLine('.lm 5', 1)).toMatchObject({ kind: 'classic', name: 'lm', param: '5' });
    expect(parseLine('.lm wide', 1)).toMatchObject({ kind: 'unknown' });
    expect(parseLine('.pa extra', 1)).toMatchObject({ kind: 'unknown' });
  });

  it('parses AI and ghost directives (FR-006-AC-3, FR-006-AC-7)', () => {
    expect(parseLine('.ai tighten', 4)).toEqual({
      kind: 'ai',
      instruction: 'tighten',
      args: ['tighten'],
      line: 4,
      raw: '.ai tighten',
    });
    expect(parseLine('.ai tone formal', 1)).toMatchObject({
      instruction: 'tone formal',
      args: ['tone', 'formal'],
    });
    expect(parseLine('.ghost', 1)).toMatchObject({ kind: 'ghost', words: 120 });
    expect(parseLine('.ghost 80', 1)).toMatchObject({ kind: 'ghost', words: 80 });
    expect(parseLine('.ghost nope', 1)).toMatchObject({ kind: 'unknown' });
    expect(parseLine('.ai', 1)).toMatchObject({ kind: 'unknown' });
  });

  it('preserves unknown and non-command lines (FR-006-AC-8)', () => {
    expect(parseLine('.mystery x', 2)).toMatchObject({ kind: 'unknown' });
    expect(parseLine('plain text', 1)).toBeNull();
    expect(parseLine(' .pa', 1)).toBeNull();
    expect(parseLine('', 1)).toBeNull();
    expect(parseLine('.pa\r', 1)).toMatchObject({ kind: 'classic', name: 'pa' });
  });

  it('supports Phase 2 custom dot handlers (T-M3-13)', () => {
    registerDotHandler('personalisetest', () => {});
    expect(registeredDotHandlers()).toContain('personalisetest');
    expect(parseLine('.personalisetest alice', 1)).toMatchObject({
      kind: 'custom',
      name: 'personalisetest',
      param: 'alice',
    });
  });

  it('parses fixture documents and tracks line numbers', () => {
    const classic = readFileSync('tests/fixtures/documents/classic-dots.txt', 'utf8');
    const { dots } = parseDocument(classic);
    expect(dots).toHaveLength(6);
    expect(dots.map((dot) => dot.line)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(dots.every((dot) => isRecognized(dot))).toBe(true);

    const unknown = readFileSync('tests/fixtures/documents/unknown-dots.txt', 'utf8');
    expect(parseDocument(unknown).dots.map((dot) => dot.kind)).toEqual([
      'unknown',
      'classic',
      'unknown',
    ]);

    const leading = readFileSync('tests/fixtures/documents/leading-space.txt', 'utf8');
    expect(parseDocument(leading).dots).toHaveLength(0);
  });
});

describe('target resolution (FR-006-AC-10)', () => {
  const text = 'intro\n\n.ai tighten\n\nfirst para\nline two\n\nsecond para';

  it('resolves the paragraph after a directive line', () => {
    const directive = text.indexOf('.ai tighten');
    expect(resolveAiTarget(text, directive)).toEqual({
      from: text.indexOf('first para'),
      to: text.indexOf('\n\nsecond para'),
      text: 'first para\nline two',
    });
  });

  it('resolves the paragraph under the cursor', () => {
    const cursor = text.indexOf('line two') + 2;
    expect(resolveAiTarget(text, cursor)).toMatchObject({
      from: text.indexOf('first para'),
      text: 'first para\nline two',
    });
  });

  it('prefers a marked selection', () => {
    const from = text.indexOf('second');
    expect(resolveAiTarget(text, 0, { from, to: text.length })).toEqual({
      from,
      to: text.length,
      text: 'second para',
    });
  });

  it('targets only the paragraph after a directive', () => {
    const text = '.ai tighten\nOld paragraph text.\n\n';
    const target = resolveAiTarget(text, 0);
    expect(target?.text).toBe('Old paragraph text.');
    expect(target?.from).toBe('.ai tighten\n'.length);
  });

  it('returns null for a blank line or a directive with no target', () => {
    const blank = text.indexOf('\n\n') + 1;
    expect(resolveAiTarget(text, blank)).toBeNull();
    expect(resolveAiTarget('.ai tighten\n\n', 0)).toBeNull();
  });

  it('resolves ghost insertion at EOF without a trailing newline', () => {
    const ghost = 'The door slowly opened.\n\n.ghost 120';
    const insertion = resolveGhostInsertion(ghost, 3);
    expect(insertion.anchor).toBe(ghost.length);
    expect(insertion.context).toBe('The door slowly opened.\n\n');
  });

  it('resolves ghost insertion after the directive when a line follows', () => {
    const ghost = '.ghost\nnext line';
    expect(resolveGhostInsertion(ghost, 1).anchor).toBe('.ghost\n'.length);
  });
});

describe('dot parser properties (NFR-007-AC-6)', () => {
  it('never throws and source export is identity for arbitrary text', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'binary' }), (text) => {
        const { dots } = parseDocument(text);
        expect(dots.every((dot) => dot.line >= 1)).toBe(true);
        expect(exportSource(text)).toBe(text);
      }),
    );
  });

  it('keeps ghost insertion anchors in bounds for arbitrary text', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'binary' }), fc.nat(100), (text, line) => {
        const { anchor } = resolveGhostInsertion(text, line);
        return anchor >= 0 && anchor <= text.length;
      }),
    );
  });

  it('keeps AI ranges in bounds when resolved', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'binary' }), fc.nat(200), (text, cursor) => {
        const target = resolveAiTarget(text, cursor);
        if (!target) return true;
        return target.from >= 0 && target.to <= text.length && target.from <= target.to;
      }),
    );
  });
});
