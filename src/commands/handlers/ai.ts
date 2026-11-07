import { dotHandler, resolveAiTarget, resolveGhostInsertion } from '../dot-parser';
import { directiveAtCursor } from '../directives';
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

function directiveNear(text: string, cursor: number) {
  return directiveAtCursor(text, cursor);
}

export function registerAiHandlers(registry: CommandRegistry): void {
  registry.register('aiRun', (context) => {
    const directive = directiveNear(context.doc.text, context.selection.from);
    if (!directive) return NOOP;

    if (directive.kind === 'custom') {
      const handler = dotHandler(directive.name);
      return handler ? (handler(directive) ?? NOOP) : NOOP;
    }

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
