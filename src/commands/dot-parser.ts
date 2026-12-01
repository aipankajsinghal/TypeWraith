import { lineAt, lineEndAt, lineStartAt } from '../utils/text';
import type { CommandIntent } from './registry';

export type ClassicDotName = 'pa' | 'he' | 'fo' | 'lm' | 'rm' | 'cp';

export type ParsedDot =
  | { kind: 'classic'; name: ClassicDotName; param: string; line: number; raw: string }
  | { kind: 'ai'; instruction: string; args: string[]; line: number; raw: string }
  | { kind: 'ghost'; words: number; line: number; raw: string }
  | { kind: 'custom'; name: string; param: string; line: number; raw: string }
  | { kind: 'unknown'; line: number; raw: string };

export interface TextRange {
  from: number;
  to: number;
  text: string;
}

export interface GhostInsertion {
  anchor: number;
  context: string;
}

/** The gateway rejects more than this many characters, so the client must window. */
export const GHOST_CONTEXT_WORDS = 1_500;

/**
 * Rough character ceiling for the window. The Worker accepts 12,000 characters;
 * 1,500 words of English is ~9,000, so this keeps a margin for long words.
 */
const GHOST_CONTEXT_CHARS = 10_000;

/**
 * Trims text to the last `maxWords` words. If the window would begin in the
 * middle of a paragraph, it is pushed forward to the next paragraph boundary so
 * the model sees whole paragraphs rather than a severed sentence.
 */
export function tailWindow(text: string, maxWords = GHOST_CONTEXT_WORDS): string {
  if (maxWords <= 0) return '';

  // Walk backwards so a huge document is never split or scanned from the front.
  let words = 0;
  let index = text.length;
  while (index > 0 && words < maxWords) {
    while (index > 0 && /\s/.test(text[index - 1] ?? '')) index -= 1;
    if (index === 0) break;
    while (index > 0 && !/\s/.test(text[index - 1] ?? '')) index -= 1;
    words += 1;
  }

  // `index === 0` means the whole document fits; there is no boundary to align.
  const cutMidParagraph = index > 0 && !/\s/.test(text[index - 1] ?? '');
  let window = text.slice(index);

  if (window.length > GHOST_CONTEXT_CHARS) {
    window = window.slice(-GHOST_CONTEXT_CHARS);
  }

  if (cutMidParagraph) {
    // Drop the severed leading paragraph, keeping whatever follows a blank line.
    const boundary = /\n[ \t]*\n[ \t]*\S/.exec(window);
    if (boundary) {
      const start = boundary.index + boundary[0].length - 1;
      window = window.slice(start);
    }
  }

  return window.trim();
}

export type DotHandler = (dot: Extract<ParsedDot, { kind: 'custom' }>) => CommandIntent | void;

const CLASSIC = new Set<ClassicDotName>(['pa', 'he', 'fo', 'lm', 'rm', 'cp']);
const DOT_LINE = /^\.([A-Za-z][A-Za-z0-9]*)(?:[ \t]+(.*))?$/;
const customHandlers = new Map<string, DotHandler>();

/**
 * Phase 1 extension point. Phase 2 adds `.ai personalise` or merge directives
 * by registering a name here; the editor and keymap do not change.
 */
export function registerDotHandler(name: string, handler: DotHandler): void {
  if (!/^[a-z][a-z0-9]*$/.test(name)) {
    throw new Error(`Invalid dot command name: ${name}`);
  }
  customHandlers.set(name, handler);
}

export function registeredDotHandlers(): string[] {
  return [...customHandlers.keys()].sort();
}

export function dotHandler(name: string): DotHandler | undefined {
  return customHandlers.get(name);
}

function normalizeLine(line: string): string {
  return line.endsWith('\r') ? line.slice(0, -1) : line;
}

export function parseLine(line: string, lineNumber: number): ParsedDot | null {
  const raw = normalizeLine(line);
  if (!raw.startsWith('.')) return null;

  const match = DOT_LINE.exec(raw);
  if (!match) {
    return { kind: 'unknown', line: lineNumber, raw };
  }

  const name = (match[1] ?? '').toLowerCase();
  const param = (match[2] ?? '').trim();

  if (CLASSIC.has(name as ClassicDotName)) {
    const classic = name as ClassicDotName;
    if (classic === 'pa') {
      return param === ''
        ? { kind: 'classic', name: classic, param, line: lineNumber, raw }
        : { kind: 'unknown', line: lineNumber, raw };
    }
    if (classic === 'lm' || classic === 'rm' || classic === 'cp') {
      return /^\d+$/.test(param)
        ? { kind: 'classic', name: classic, param, line: lineNumber, raw }
        : { kind: 'unknown', line: lineNumber, raw };
    }
    return { kind: 'classic', name: classic, param, line: lineNumber, raw };
  }

  if (name === 'ai') {
    if (param === '') return { kind: 'unknown', line: lineNumber, raw };
    return {
      kind: 'ai',
      instruction: param,
      args: param.split(/\s+/),
      line: lineNumber,
      raw,
    };
  }

  if (name === 'ghost') {
    if (param === '') {
      return { kind: 'ghost', words: 120, line: lineNumber, raw };
    }
    if (/^\d+$/.test(param) && Number(param) > 0) {
      return { kind: 'ghost', words: Number(param), line: lineNumber, raw };
    }
    return { kind: 'unknown', line: lineNumber, raw };
  }

  if (customHandlers.has(name)) {
    return { kind: 'custom', name, param, line: lineNumber, raw };
  }

  return { kind: 'unknown', line: lineNumber, raw };
}

export function parseDocument(text: string): { dots: ParsedDot[]; lines: string[] } {
  const lines = text.split('\n');
  const dots: ParsedDot[] = [];
  lines.forEach((line, index) => {
    const parsed = parseLine(line, index + 1);
    if (parsed) dots.push(parsed);
  });
  return { dots, lines };
}

export function isRecognized(dot: ParsedDot): boolean {
  return dot.kind !== 'unknown';
}

/**
 * The directive that owns a line: a directive on that line wins, otherwise the
 * nearest directive above it across blank lines, scoped to its own paragraph
 * block. One rule for both the run bar and the request payload.
 */
export function directiveOnLineAbove(
  text: string,
  lineNumber: number,
): Extract<ParsedDot, { kind: 'ai' | 'ghost' | 'custom' }> | null {
  const lines = text.split('\n');
  const lineText = (number: number): string => lines[number - 1] ?? '';

  const onLine = parseLine(lineText(lineNumber), lineNumber);
  if (onLine?.kind === 'ai' || onLine?.kind === 'ghost' || onLine?.kind === 'custom') {
    return onLine;
  }

  // Walk up to the first line of the enclosing paragraph.
  let first = lineNumber;
  while (first > 1 && !isParagraphBoundary(lineText(first - 1))) first -= 1;

  // The owning directive is the nearest dot line above it, across blank lines.
  let above = first - 1;
  while (above >= 1 && lineText(above).trim() === '') above -= 1;
  if (above < 1) return null;

  const parsed = parseLine(lineText(above), above);
  return parsed?.kind === 'ai' || parsed?.kind === 'ghost' || parsed?.kind === 'custom'
    ? parsed
    : null;
}

/**
 * A dot line is an instruction, never prose, so it bounds a paragraph the same
 * way a blank line does. Without this, a directive directly above the text it
 * targets is swallowed into the target range and replaced on accept.
 */
function isParagraphBoundary(line: string): boolean {
  return line.trim() === '' || parseLine(line, 0) !== null;
}

function paragraphAt(text: string, offset: number, minLine = 1): TextRange | null {
  const line = lineAt(text, offset);
  if (line.text.trim() === '') return null;

  const lines = text.split('\n');
  let first = line.number;
  let last = line.number;

  while (first > minLine && !isParagraphBoundary(lines[first - 2] ?? '')) first -= 1;
  while (last < lines.length && !isParagraphBoundary(lines[last] ?? '')) last += 1;

  const from = lineStartAt(text, first);
  const to = lineEndAt(text, last);
  return { from, to, text: text.slice(from, to) };
}

export function resolveAiTarget(
  text: string,
  cursor: number,
  selection?: { from: number; to: number },
): TextRange | null {
  if (selection && selection.from !== selection.to) {
    const from = Math.min(selection.from, selection.to);
    const to = Math.max(selection.from, selection.to);
    return { from, to, text: text.slice(from, to) };
  }

  const line = lineAt(text, cursor);
  const parsed = parseLine(line.text, line.number) ?? directiveOnLineAbove(text, line.number);

  if (parsed?.kind === 'ai') {
    const lines = text.split('\n');
    for (let number = parsed.line + 1; number <= lines.length; number += 1) {
      const candidate = lines[number - 1] ?? '';
      if (parseLine(candidate, number)) continue;
      if (candidate.trim() !== '') {
        return paragraphAt(text, lineStartAt(text, number), parsed.line + 1);
      }
    }
    return null;
  }

  return paragraphAt(text, cursor);
}

/** Insert-type directives never look for a following paragraph. */
export function resolveGhostInsertion(text: string, directiveLine: number): GhostInsertion {
  const lines = text.split('\n');
  const safeLine = Math.max(1, Math.min(lines.length, directiveLine));
  const line = lineAt(text, lineStartAt(text, safeLine));
  const anchor = line.to < text.length ? line.to + 1 : text.length;
  return { anchor, context: tailWindow(text.slice(0, line.from)) };
}
