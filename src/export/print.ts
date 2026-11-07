import { parseLine } from '../commands/dot-parser';
import { parseInline, parsePreview, type InlineToken, type PreviewBlock } from './preview';

const PAGE_BREAK = '\u0000';
const PAGE_CAPACITY_LINES = 55;

export interface PrintSettings {
  header: string;
  footer: string;
  marginLeft: number;
  marginRight: number;
}

export interface PrintPage {
  number: number;
  blocks: PreviewBlock[];
  header: string;
  footer: string;
  marginLeft: number;
  marginRight: number;
}

export interface PrintDocument {
  settings: PrintSettings;
  pages: PrintPage[];
}

function withPageNumber(text: string, page: number): string {
  return text.replace(/#/g, String(page));
}

function clampMargin(value: number): number {
  return Math.max(0, Math.min(30, Math.round(value)));
}

/** Splits a document into print pages and applies the classic formatting commands. */
export function buildPrintDocument(text: string): PrintDocument {
  const lines = text.split('\n');
  const content: string[] = [];
  const settings: PrintSettings = { header: '', footer: '', marginLeft: 0, marginRight: 0 };
  let linesOnPage = 0;

  for (const line of lines) {
    const dot = parseLine(line, 0);
    if (dot?.kind === 'classic') {
      if (dot.name === 'he') {
        settings.header = dot.param;
        continue;
      }
      if (dot.name === 'fo') {
        settings.footer = dot.param;
        continue;
      }
      if (dot.name === 'lm') {
        settings.marginLeft = clampMargin(Number(dot.param));
        continue;
      }
      if (dot.name === 'rm') {
        settings.marginRight = clampMargin(Number(dot.param));
        continue;
      }
      if (dot.name === 'pa') {
        content.push(PAGE_BREAK);
        linesOnPage = 0;
        continue;
      }
      if (dot.name === 'cp') {
        if (PAGE_CAPACITY_LINES - linesOnPage < Number(dot.param)) {
          content.push(PAGE_BREAK);
          linesOnPage = 0;
        }
        continue;
      }
    }
    content.push(line);
    linesOnPage += 1;
  }

  const segments = content
    .join('\n')
    .split(PAGE_BREAK)
    .map((segment) => segment.trim());
  while (segments.length > 1 && segments[segments.length - 1] === '') segments.pop();

  const pages = segments.map((segment, index) => ({
    number: index + 1,
    blocks: parsePreview(segment),
    header: withPageNumber(settings.header, index + 1),
    footer: withPageNumber(settings.footer, index + 1),
    marginLeft: settings.marginLeft,
    marginRight: settings.marginRight,
  }));

  return { settings, pages };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inlineHtml(token: InlineToken): string {
  let html = escapeHtml(token.text);
  if (token.code) html = `<code>${html}</code>`;
  if (token.italic) html = `<em>${html}</em>`;
  if (token.bold) html = `<strong>${html}</strong>`;
  if (token.strike) html = `<s>${html}</s>`;
  return html;
}

function inlineText(text: string): string {
  return parseInline(text).map(inlineHtml).join('');
}

function blockHtml(block: PreviewBlock): string {
  if (block.kind === 'hr') return '<hr>';
  if (block.kind === 'code') return `<pre>${escapeHtml(block.text)}</pre>`;
  if (block.kind === 'heading') {
    const level = Math.min(3, Math.max(1, block.level));
    return `<h${level}>${inlineText(block.text)}</h${level}>`;
  }
  if (block.kind === 'list') {
    const tag = block.ordered ? 'ol' : 'ul';
    const items = block.items.map((item) => `<li>${inlineText(item)}</li>`).join('');
    return `<${tag}>${items}</${tag}>`;
  }
  if (block.kind === 'quote') return `<blockquote>${inlineText(block.text)}</blockquote>`;
  return `<p>${inlineText(block.text)}</p>`;
}

/** Self-contained HTML for the print window; no scripts and no user HTML. */
export function renderPrintHtml(document: PrintDocument): string {
  const pages = document.pages
    .map(
      (
        page,
      ) => `<section class="page" style="padding-left:${page.marginLeft}ch;padding-right:${page.marginRight}ch">
  <header>${escapeHtml(page.header)}</header>
  <main>${page.blocks.map(blockHtml).join('\n')}</main>
  <footer>${escapeHtml(page.footer)}</footer>
</section>`,
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>TypeWraith</title>
<style>
  @page { size: letter; margin: 0.75in; }
  html, body { margin: 0; padding: 0; background: #fff; color: #111; }
  body { font-family: Georgia, 'Times New Roman', serif; font-size: 12pt; line-height: 1.55; }
  .page { box-sizing: border-box; min-height: 9.5in; display: flex; flex-direction: column; page-break-after: always; }
  .page:last-child { page-break-after: auto; }
  header, footer { font-family: ui-monospace, monospace; font-size: 9pt; letter-spacing: 0.08em; color: #555; }
  header { border-bottom: 1px solid #bbb; padding-bottom: 4px; margin-bottom: 18px; }
  footer { border-top: 1px solid #bbb; padding-top: 4px; margin-top: auto; }
  main { flex: 1; }
  p { margin: 0 0 0.8em; }
  h1, h2, h3 { margin: 1.2em 0 0.4em; line-height: 1.2; }
  blockquote { margin: 0.8em 0; padding-left: 1em; border-left: 2px solid #999; color: #444; }
  pre { white-space: pre-wrap; font-family: ui-monospace, monospace; font-size: 10pt; }
  hr { border: 0; border-top: 1px solid #999; margin: 1.2em 0; }
  @media print {
    .page { min-height: auto; }
    header { position: running(header); }
  }
</style>
</head>
<body>
${pages}
</body>
</html>`;
}
