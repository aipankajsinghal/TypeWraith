import { exportMarkdown } from './markdown';

export type PreviewBlock =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'quote'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'hr' };

export interface InlineToken {
  text: string;
  bold: boolean;
  italic: boolean;
  code: boolean;
  strike: boolean;
}

const HEADING = /^(#{1,6})\s+(.*)$/;
const HR = /^(?:-{3,}|\*{3,}|_{3,})$/;
const QUOTE = /^>\s?(.*)$/;
const LIST = /^\s*(?:([-*+])|(\d+)\.)\s+(.*)$/;
const FENCE = /^```/;

function isBlockStart(line: string): boolean {
  return (
    FENCE.test(line) || HEADING.test(line) || HR.test(line) || QUOTE.test(line) || LIST.test(line)
  );
}

/** Turns a document into a small, safe block model for the rendered preview. */
export function parsePreview(text: string): PreviewBlock[] {
  const lines = exportMarkdown(text).split('\n');
  const blocks: PreviewBlock[] = [];
  let paragraph: string[] = [];

  const flushParagraph = (): void => {
    if (paragraph.length === 0) return;
    blocks.push({ kind: 'paragraph', text: paragraph.join(' ').trim() });
    paragraph = [];
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';

    if (line.trim() === '') {
      flushParagraph();
      continue;
    }

    if (FENCE.test(line)) {
      flushParagraph();
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !FENCE.test(lines[index] ?? '')) {
        code.push(lines[index] ?? '');
        index += 1;
      }
      blocks.push({ kind: 'code', text: code.join('\n') });
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      flushParagraph();
      blocks.push({
        kind: 'heading',
        level: heading[1]?.length ?? 1,
        text: heading[2] ?? '',
      });
      continue;
    }

    if (HR.test(line.trim())) {
      flushParagraph();
      blocks.push({ kind: 'hr' });
      continue;
    }

    const quote = QUOTE.exec(line);
    if (quote) {
      flushParagraph();
      const quoted: string[] = [quote[1] ?? ''];
      while (index + 1 < lines.length) {
        const next = QUOTE.exec(lines[index + 1] ?? '');
        if (!next) break;
        quoted.push(next[1] ?? '');
        index += 1;
      }
      blocks.push({ kind: 'quote', text: quoted.join(' ').trim() });
      continue;
    }

    const list = LIST.exec(line);
    if (list) {
      flushParagraph();
      const ordered = list[2] !== undefined;
      const items: string[] = [list[3] ?? ''];
      while (index + 1 < lines.length) {
        const next = LIST.exec(lines[index + 1] ?? '');
        if (!next) break;
        items.push(next[3] ?? '');
        index += 1;
      }
      blocks.push({ kind: 'list', ordered, items });
      continue;
    }

    if (isBlockStart(line)) {
      flushParagraph();
    }
    paragraph.push(line.trim());
  }

  flushParagraph();
  return blocks;
}

const INLINE = /(\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\*[^*]+\*|_[^_]+_|`[^`]+`)/g;

/** Splits inline Markdown into safe tokens; it never produces raw HTML. */
export function parseInline(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let last = 0;

  for (const match of text.matchAll(INLINE)) {
    const index = match.index ?? 0;
    if (index > last) tokens.push(token(text.slice(last, index)));
    const raw = match[0];

    if (raw.startsWith('**') || raw.startsWith('__')) {
      tokens.push({ ...token(raw.slice(2, -2)), bold: true });
    } else if (raw.startsWith('~~')) {
      tokens.push({ ...token(raw.slice(2, -2)), strike: true });
    } else if (raw.startsWith('`')) {
      tokens.push({ ...token(raw.slice(1, -1)), code: true });
    } else {
      tokens.push({ ...token(raw.slice(1, -1)), italic: true });
    }
    last = index + raw.length;
  }

  if (last < text.length) tokens.push(token(text.slice(last)));
  return tokens.filter((item) => item.text !== '');
}

function token(text: string): InlineToken {
  return { text, bold: false, italic: false, code: false, strike: false };
}
