import { lineAt } from '../../utils/text';
import {
  parseDocument,
  resolveAiTarget,
  resolveGhostInsertion,
  type ParsedDot,
} from '../dot-parser';
import { NOOP, type CommandRegistry } from '../registry';

export interface AiRunPayload {
  directive: 'ai' | 'ghost';
  instruction: string;
  type: 'replace' | 'insert';
  from: number;
  to: number;
  originalText: string;
  context?: string;
  words?: number;
}

function directiveNear(text: string, cursor: number): ParsedDot | undefined {
  const line = lineAt(text, cursor);
  const { dots } = parseDocument(text);
  return dots
    .filter(
      (dot) =>
        (dot.kind === 'ai' || dot.kind === 'ghost') &&
        (dot.line === line.number || dot.line === line.number - 1),
    )
    .sort((a, b) => b.line - a.line)[0];
}

export function registerAiHandlers(registry: CommandRegistry): void {
  registry.register('aiRun', (context) => {
    const directive = directiveNear(context.doc.text, context.selection.from);
    if (!directive) return NOOP;

    if (directive.kind === 'ai') {
      const target = resolveAiTarget(context.doc.text, context.selection.from, {
        from: context.selection.from,
        to: context.selection.to,
      });
      if (!target) return NOOP;

      const payload: AiRunPayload = {
        directive: 'ai',
        instruction: directive.instruction,
        type: 'replace',
        from: target.from,
        to: target.to,
        originalText: target.text,
      };
      return { kind: 'effect', effect: 'ai-run', payload };
    }

    if (directive.kind === 'ghost') {
      const insertion = resolveGhostInsertion(context.doc.text, directive.line);
      const payload: AiRunPayload = {
        directive: 'ghost',
        instruction: 'continue',
        type: 'insert',
        from: insertion.anchor,
        to: insertion.anchor,
        originalText: '',
        context: insertion.context,
        words: directive.words,
      };
      return { kind: 'effect', effect: 'ai-run', payload };
    }

    return NOOP;
  });

  registry.register('ghostAccept', () => ({ kind: 'effect', effect: 'ghost-accept' }));
  registry.register('aiReject', () => ({ kind: 'effect', effect: 'ghost-reject' }));
}
