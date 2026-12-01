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

  describe('A-003: a dot line bounds the target paragraph', () => {
    // The layout the README and docs use: directive directly above the prose.
    const tight = '.ai tighten\nHello world\nsecond line';

    it('excludes the directive when the caret is in the paragraph below it', () => {
      const target = resolveAiTarget(tight, tight.indexOf('Hello'));
      expect(target?.text).toBe('Hello world\nsecond line');
      expect(target?.from).toBe('.ai tighten\n'.length);
      expect(target?.text.startsWith('.ai')).toBe(false);
    });

    it('gives the same answer from any line of that paragraph', () => {
      for (const needle of ['Hello', 'second line']) {
        expect(resolveAiTarget(tight, tight.indexOf(needle))?.text).toBe(
          'Hello world\nsecond line',
        );
      }
    });

    it('still works when a blank line separates directive and paragraph', () => {
      const spaced = '.ai tighten\n\nHello world\nsecond line';
      expect(resolveAiTarget(spaced, spaced.indexOf('Hello'))?.text).toBe(
        'Hello world\nsecond line',
      );
    });

    it('does not reach past another directive into the previous paragraph', () => {
      const twoDots = 'First paragraph.\n\n.ai tighten\nSecond paragraph.\n\n.ai proofread\nThird.';
      const second = resolveAiTarget(twoDots, twoDots.indexOf('Second'));
      expect(second?.text).toBe('Second paragraph.');

      const third = resolveAiTarget(twoDots, twoDots.indexOf('Third'));
      expect(third?.text).toBe('Third.');
    });

    it('treats an unknown dot line as a boundary too', () => {
      const withUnknown = '.mystery x\nProse here.';
      expect(resolveAiTarget(withUnknown, withUnknown.indexOf('Prose'))?.text).toBe('Prose here.');
    });

    it('never returns a range that covers the directive line', () => {
      const target = resolveAiTarget(tight, tight.indexOf('Hello'));
      expect(target).not.toBeNull();
      expect(target!.from).toBeGreaterThan(0);
    });
  });

  it('resolves ghost insertion at EOF without a trailing newline', () => {
    const ghost = 'The door slowly opened.\n\n.ghost 120';
    const insertion = resolveGhostInsertion(ghost, 3);
    expect(insertion.anchor).toBe(ghost.length);
    expect(insertion.context).toBe('The door slowly opened.');
  });

  it('windows ghost context to the tail rather than the whole document (A-001)', () => {
    const para = `${'word '.repeat(200).trim()}\n\n`;
    const big = para.repeat(30); // 6,000 words, far above the 1,500-word window
    const text = `${big}.ghost\n`;
    const { context } = resolveGhostInsertion(text, 61);

    expect(context.length).toBeLessThan(12_000);
    expect(context.split(/\s+/).length).toBeLessThanOrEqual(1_500);
    // The tail is kept: the last paragraph before the directive survives.
    expect(context).toContain('word word word');
    expect(context.startsWith('word')).toBe(true);
  });

  it('keeps short documents whole', () => {
    const text = 'Short paragraph.\n\n.ghost\n';
    expect(resolveGhostInsertion(text, 3).context).toBe('Short paragraph.');
  });

  it('does not start the window mid-word', () => {
    const text = `${'alpha '.repeat(2_000).trim()}\n\n.ghost\n`;
    const { context } = resolveGhostInsertion(text, 2001);
    expect(context.startsWith('alpha')).toBe(true);
    expect(context.startsWith('lpha')).toBe(false);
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
