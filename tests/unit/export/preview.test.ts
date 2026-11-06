import { describe, expect, it } from 'vitest';
import { parseInline, parsePreview } from '../../../src/export/preview';

describe('preview rendering (FR-010)', () => {
  it('drops directives and turns .pa into a rule', () => {
    const blocks = parsePreview('.ai tighten\nOld paragraph.\n.pa\nNext paragraph.');
    expect(blocks).toEqual([
      { kind: 'paragraph', text: 'Old paragraph.' },
      { kind: 'hr' },
      { kind: 'paragraph', text: 'Next paragraph.' },
    ]);
  });

  it('keeps unknown dot lines as content', () => {
    expect(parsePreview('.mystery value\nText.')).toEqual([
      { kind: 'paragraph', text: '.mystery value Text.' },
    ]);
  });

  it('parses headings, lists, quotes, and code', () => {
    const blocks = parsePreview('# Title\n\n- one\n- two\n\n> quote\n\n```\nconst x = 1;\n```');
    expect(blocks).toEqual([
      { kind: 'heading', level: 1, text: 'Title' },
      { kind: 'list', ordered: false, items: ['one', 'two'] },
      { kind: 'quote', text: 'quote' },
      { kind: 'code', text: 'const x = 1;' },
    ]);
  });

  it('parses inline emphasis without producing HTML', () => {
    expect(parseInline('A **bold** and *italic* and `code` and ~~gone~~.')).toEqual([
      { text: 'A ', bold: false, italic: false, code: false, strike: false },
      { text: 'bold', bold: true, italic: false, code: false, strike: false },
      { text: ' and ', bold: false, italic: false, code: false, strike: false },
      { text: 'italic', bold: false, italic: true, code: false, strike: false },
      { text: ' and ', bold: false, italic: false, code: false, strike: false },
      { text: 'code', bold: false, italic: false, code: true, strike: false },
      { text: ' and ', bold: false, italic: false, code: false, strike: false },
      { text: 'gone', bold: false, italic: false, code: false, strike: true },
      { text: '.', bold: false, italic: false, code: false, strike: false },
    ]);
  });

  it('treats script-style text as text', () => {
    const blocks = parsePreview('<script>alert(1)</script>');
    expect(blocks).toEqual([{ kind: 'paragraph', text: '<script>alert(1)</script>' }]);
  });
});
