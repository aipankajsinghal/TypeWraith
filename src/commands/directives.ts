import { parseDocument, resolveAiTarget, resolveGhostInsertion } from './dot-parser';
import { lineStartAt } from '../utils/text';

export interface DirectiveEntry {
  line: number;
  command: '.ai' | '.ghost';
  label: string;
  target: string;
  from: number;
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

/** Lists the AI directives in document order for the outline panel. */
export function listDirectives(text: string): DirectiveEntry[] {
  const { dots } = parseDocument(text);
  const entries: DirectiveEntry[] = [];

  for (const dot of dots) {
    if (dot.kind !== 'ai' && dot.kind !== 'ghost') continue;
    const from = lineStartAt(text, dot.line);

    if (dot.kind === 'ai') {
      const target = resolveAiTarget(text, from);
      entries.push({
        line: dot.line,
        command: '.ai',
        label: dot.instruction,
        target: target?.text ?? 'No following paragraph',
        from,
      });
    } else {
      const insertion = resolveGhostInsertion(text, dot.line);
      entries.push({
        line: dot.line,
        command: '.ghost',
        label: `continue ${dot.words} words`,
        target: prosePreview(insertion.context),
        from,
      });
    }
  }

  return entries;
}
