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

/** The directive on the cursor line, or the one that owns the caret's paragraph. */
export function directiveAtCursor(
  text: string,
  cursor: number,
): Extract<ParsedDot, { kind: 'ai' | 'ghost' | 'custom' }> | null {
  const lines = text.split('\n');
  const lineText = (number: number): string => lines[number - 1] ?? '';
  const runnable = (number: number) => {
    const parsed = parseLine(lineText(number), number);
    return parsed?.kind === 'ai' || parsed?.kind === 'ghost' || parsed?.kind === 'custom'
      ? parsed
      : null;
  };

  const start = lineAt(text, cursor).number;
  const onCursorLine = runnable(start);
  if (onCursorLine) return onCursorLine;

  // Walk to the first line of the paragraph holding the caret. A directive or a
  // blank line marks the boundary, so a caret on any line of the target
  // paragraph resolves to the same directive.
  let first = start;
  while (first > 1) {
    const above = lineText(first - 1);
    if (above.trim() === '' || parseLine(above, first - 1) !== null) break;
    first -= 1;
  }

  // The owning directive is the nearest dot line above the paragraph, across
  // any run of blank lines.
  let above = first - 1;
  while (above >= 1 && lineText(above).trim() === '') above -= 1;
  return above >= 1 ? runnable(above) : null;
}

/** The directive entry for the caret, with its target preview. */
export function directiveEntryAt(text: string, cursor: number): DirectiveEntry | null {
  const dot = directiveAtCursor(text, cursor);
  if (!dot || dot.kind === 'custom') return null;
  return entryFor(text, dot);
}
