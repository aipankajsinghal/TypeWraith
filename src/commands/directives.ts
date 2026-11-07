import {
  parseDocument,
  parseLine,
  resolveAiTarget,
  resolveGhostInsertion,
  type ParsedDot,
} from './dot-parser';
import { lineAt, lineStartAt } from '../utils/text';

export interface DirectiveEntry {
  line: number;
  command: '.ai' | '.ghost';
  label: string;
  target: string;
  from: number;
  runnable: boolean;
}

function prosePreview(context: string): string {
  const prose = context
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('.'))
    .join('\n')
    .trim();
  const paragraphs = prose.split(/\n\s*\n/).filter(Boolean);
  return paragraphs[paragraphs.length - 1] ?? 'Start of document';
}

function entryFor(text: string, dot: Extract<ParsedDot, { kind: 'ai' | 'ghost' }>): DirectiveEntry {
  const from = lineStartAt(text, dot.line);

  if (dot.kind === 'ai') {
    const target = resolveAiTarget(text, from);
    return {
      line: dot.line,
      command: '.ai',
      label: dot.instruction,
      target: target?.text ?? 'No following paragraph',
      from,
      runnable: target !== null,
    };
  }

  const insertion = resolveGhostInsertion(text, dot.line);
  return {
    line: dot.line,
    command: '.ghost',
    label: `continue ${dot.words} words`,
    target: prosePreview(insertion.context),
    from,
    runnable: true,
  };
}

/** Lists the AI directives in document order for the outline panel. */
export function listDirectives(text: string): DirectiveEntry[] {
  const { dots } = parseDocument(text);
  const entries: DirectiveEntry[] = [];

  for (const dot of dots) {
    if (dot.kind === 'ai' || dot.kind === 'ghost') entries.push(entryFor(text, dot));
  }

  return entries;
}

/** The directive on the cursor line, or the nearest one above a blank line. */
export function directiveAtCursor(
  text: string,
  cursor: number,
): Extract<ParsedDot, { kind: 'ai' | 'ghost' | 'custom' }> | null {
  let number = lineAt(text, cursor).number;
  let first = true;

  for (;;) {
    const line = lineAt(text, lineStartAt(text, number));
    const parsed = parseLine(line.text, line.number);
    if (parsed?.kind === 'ai' || parsed?.kind === 'ghost' || parsed?.kind === 'custom') {
      return parsed;
    }
    if (!first && line.text.trim() !== '') return null;
    if (number <= 1) return null;
    number -= 1;
    first = false;
  }
}

/** The directive entry for the caret, with its target preview. */
export function directiveEntryAt(text: string, cursor: number): DirectiveEntry | null {
  const dot = directiveAtCursor(text, cursor);
  if (!dot || dot.kind === 'custom') return null;
  return entryFor(text, dot);
}
