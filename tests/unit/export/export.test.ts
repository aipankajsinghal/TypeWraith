import { describe, expect, it } from 'vitest';
import { marked } from 'marked';
import { exportMarkdown, exportPlaintext, exportSource } from '../../../src/export/markdown';

const SOURCE = 'Hello\n.ai tighten\nWorld\n.pa\n.unknown keep\n';

const html = (markdown: string): string => marked.parse(markdown, { async: false }) as string;

describe('export', () => {
  it('strips recognized directives and turns .pa into a rule in Markdown (FR-010-AC-1)', () => {
    // Hello and World were one paragraph split by the removed directive line.
    expect(exportMarkdown(SOURCE)).toBe('Hello\nWorld\n\n---\n\n.unknown keep\n');
  });

  it('strips directives and turns .pa into a form feed in plain text (FR-010-AC-2)', () => {
    expect(exportPlaintext('.pa\nBody\n')).toBe('\f\nBody\n');
    expect(exportPlaintext('Hello\n.ai tighten\nWorld\n')).toBe('Hello\nWorld\n');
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

describe('A-017: .pa must render as a break, never a heading', () => {
  it('does not turn the paragraph above a page break into a heading', () => {
    const rendered = html(exportMarkdown('Chapter one text\n.pa\nChapter two'));

    // The buggy output put `---` directly under the text, which CommonMark
    // reads as a setext underline and renders as <h2>.
    expect(rendered).not.toContain('<h2>');
    expect(rendered).toContain('<hr>');
    expect(rendered).toContain('<p>Chapter one text</p>');
    expect(rendered).toContain('<p>Chapter two</p>');
  });

  it('renders one rule per page break, with the text around them intact', () => {
    const rendered = html(exportMarkdown('One\n.pa\nTwo\n.pa\nThree'));
    expect(rendered.match(/<hr>/g) ?? []).toHaveLength(2);
    for (const word of ['One', 'Two', 'Three']) {
      expect(rendered).toContain(`<p>${word}</p>`);
    }
  });

  it('does not emit doubled blank lines or a leading blank line', () => {
    expect(exportMarkdown('.pa\nBody')).toBe('---\n\nBody');
    expect(exportMarkdown('Text\n\n.pa\n\nBody')).toBe('Text\n\n---\n\nBody');
  });

  it('keeps back-to-back page breaks distinguishable', () => {
    const rendered = html(exportMarkdown('A\n.pa\n.pa\nB'));
    expect(rendered).not.toContain('<h2>');
    expect(rendered.match(/<hr>/g) ?? []).toHaveLength(2);
  });

  it('leaves a document without page breaks untouched', () => {
    expect(exportMarkdown('Just prose.\n\n.ai tighten\nMore prose.')).toBe(
      'Just prose.\n\nMore prose.',
    );
  });
});
