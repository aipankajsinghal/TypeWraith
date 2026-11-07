import { describe, expect, it } from 'vitest';
import { buildPrintDocument, renderPrintHtml } from '../../../src/export/print';

describe('print layout (FR-008, FR-018)', () => {
  it('applies headers, footers, margins, and page breaks', () => {
    const document = buildPrintDocument(
      '.he Draft #\n.lm 5\n.rm 10\nFirst paragraph.\n.pa\nSecond paragraph.\n.fo Page #',
    );

    expect(document.pages).toHaveLength(2);
    expect(document.pages[0]).toMatchObject({
      number: 1,
      header: 'Draft 1',
      footer: 'Page 1',
      marginLeft: 5,
      marginRight: 10,
    });
    expect(document.pages[0]?.blocks).toEqual([{ kind: 'paragraph', text: 'First paragraph.' }]);
    expect(document.pages[1]).toMatchObject({ number: 2, header: 'Draft 2', footer: 'Page 2' });
    expect(document.pages[1]?.blocks).toEqual([{ kind: 'paragraph', text: 'Second paragraph.' }]);
  });

  it('treats .cp as conditional on the lines left on the page', () => {
    expect(buildPrintDocument('One.\n.cp 3\nTwo.').pages).toHaveLength(1);
    expect(buildPrintDocument('One.\n.cp 60\nTwo.').pages).toHaveLength(2);

    const nearFull = `${Array.from({ length: 54 }, (_, index) => `Line ${index}`).join('\n')}\n.cp 3\nLast.`;
    expect(buildPrintDocument(nearFull).pages).toHaveLength(2);
  });

  it('renders escaped HTML with page furniture', () => {
    const document = buildPrintDocument('.he Draft #\n<script>alert(1)</script>\n.pa\nTwo.');
    const html = renderPrintHtml(document);
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>');
    expect(html).toContain('<header>Draft 1</header>');
    expect(html).toContain('<header>Draft 2</header>');
    expect(html).toContain('@page');
  });

  it('clamps margins and keeps at least one page', () => {
    const document = buildPrintDocument('.lm 999\n.rm -4\n\n');
    expect(document.pages).toHaveLength(1);
    expect(document.pages[0]?.marginLeft).toBe(30);
    expect(document.pages[0]?.marginRight).toBe(0);
  });
});
