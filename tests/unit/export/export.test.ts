import { describe, expect, it } from 'vitest';
import { exportMarkdown, exportPlaintext, exportSource } from '../../../src/export/markdown';

const SOURCE = 'Hello\n.ai tighten\nWorld\n.pa\n.unknown keep\n';

describe('export', () => {
  it('strips recognized directives and turns .pa into a rule in Markdown (FR-010-AC-1)', () => {
    expect(exportMarkdown(SOURCE)).toBe('Hello\nWorld\n---\n.unknown keep\n');
  });

  it('strips directives and turns .pa into a form feed in plain text (FR-010-AC-2)', () => {
    expect(exportPlaintext(SOURCE)).toBe('Hello\nWorld\n\f\n.unknown keep\n');
  });

  it('preserves unknown dot lines and leading-space dots (FR-010-AC-3)', () => {
    expect(exportMarkdown('.keep me\n .pa\n')).toBe('.keep me\n .pa\n');
  });

  it('keeps the source exactly for backup (FR-010-AC-4)', () => {
    expect(exportSource(SOURCE)).toBe(SOURCE);
  });

  it('removes classic formatting directives', () => {
    expect(exportMarkdown('.he Header\nBody\n.fo Footer\n')).toBe('Body\n');
  });
});
