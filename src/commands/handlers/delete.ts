import { lineAt, moveWordRight } from '../../utils/text';
import { nextGraphemeEnd, previousGraphemeStart } from '../../utils/unicode';
import type { CommandIntent, CommandContext, CommandRegistry } from '../registry';
function replace(from: number, to: number): CommandIntent {
  return {
    kind: 'transaction',
    changes: [{ from, to, insert: '' }],
    selection: { from, to: from },
    userEvent: 'delete',
  };
}

function selectionRange(context: CommandContext): { from: number; to: number } | null {
  return context.selection.from === context.selection.to
    ? null
    : {
        from: Math.min(context.selection.from, context.selection.to),
        to: Math.max(context.selection.from, context.selection.to),
      };
}

export function registerDeleteHandlers(registry: CommandRegistry): void {
  registry.register('deleteChar', (context) => {
    const range = selectionRange(context);
    if (range) return replace(range.from, range.to);

    const position = context.selection.from;
    return replace(position, nextGraphemeEnd(context.doc.text, position));
  });

  registry.register('deleteWord', (context) => {
    const range = selectionRange(context);
    if (range) return replace(range.from, range.to);

    const position = context.selection.from;
    const to = moveWordRight(context.doc.text, position);
    return replace(position, to);
  });

  registry.register('deleteLine', (context) => {
    const line = lineAt(context.doc.text, context.selection.from);
    const from = line.from;
    const to = line.to < context.doc.text.length ? line.to + 1 : line.to;
    return replace(from, to);
  });

  registry.register('backspace', (context) => {
    const range = selectionRange(context);
    if (range) return replace(range.from, range.to);

    const position = context.selection.from;
    return replace(previousGraphemeStart(context.doc.text, position), position);
  });
}
