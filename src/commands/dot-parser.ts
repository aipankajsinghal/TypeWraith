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

function paragraphAt(text: string, offset: number, minLine = 1): TextRange | null {
  const line = lineAt(text, offset);
  if (line.text.trim() === '') return null;

  const lines = text.split('\n');
  let first = line.number;
  let last = line.number;

  while (first > minLine && (lines[first - 2] ?? '').trim() !== '') first -= 1;
  while (last < lines.length && (lines[last] ?? '').trim() !== '') last += 1;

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
  const parsed = parseLine(line.text, line.number);

  if (parsed?.kind === 'ai') {
    const lines = text.split('\n');
    for (let number = line.number + 1; number <= lines.length; number += 1) {
      const candidate = lines[number - 1] ?? '';
      if (parseLine(candidate, number)) continue;
      if (candidate.trim() !== '') {
        return paragraphAt(text, lineStartAt(text, number), line.number + 1);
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
  return { anchor, context: text.slice(0, line.from) };
}
