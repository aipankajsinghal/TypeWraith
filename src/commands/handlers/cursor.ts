import { lineEnd, lineStart, moveVertical, moveWordLeft, moveWordRight } from '../../utils/text';
import { nextGraphemeEnd, previousGraphemeStart } from '../../utils/unicode';
import type { CommandIntent, CommandRegistry, CommandContext } from '../registry';

function cursor(pos: number): CommandIntent {
  return { kind: 'selection', selection: { from: pos, to: pos } };
}

function anchor(context: CommandContext): number {
  return Math.min(context.selection.from, context.selection.to);
}

function focus(context: CommandContext): number {
  return Math.max(context.selection.from, context.selection.to);
}

export function registerCursorHandlers(registry: CommandRegistry): void {
  registry.register('cursorUp', (context) =>
    cursor(moveVertical(context.doc.text, anchor(context), -1)),
  );
  registry.register('cursorDown', (context) =>
    cursor(moveVertical(context.doc.text, focus(context), 1)),
  );
  registry.register('cursorLeft', (context) =>
    context.selection.from === context.selection.to
      ? cursor(previousGraphemeStart(context.doc.text, context.selection.from))
      : cursor(anchor(context)),
  );
  registry.register('cursorRight', (context) =>
    context.selection.from === context.selection.to
      ? cursor(nextGraphemeEnd(context.doc.text, context.selection.to))
      : cursor(focus(context)),
  );
  registry.register('wordLeft', (context) =>
    cursor(moveWordLeft(context.doc.text, anchor(context))),
  );
  registry.register('wordRight', (context) =>
    cursor(moveWordRight(context.doc.text, focus(context))),
  );
  registry.register('pageUp', (context) =>
    cursor(moveVertical(context.doc.text, anchor(context), -(context.pageSize - 1))),
  );
  registry.register('pageDown', (context) =>
    cursor(moveVertical(context.doc.text, focus(context), context.pageSize - 1)),
  );
  registry.register('lineStart', (context) => cursor(lineStart(context.doc.text, anchor(context))));
  registry.register('lineEnd', (context) => cursor(lineEnd(context.doc.text, focus(context))));
  registry.register('docStart', () => cursor(0));
  registry.register('docEnd', (context) => cursor(context.doc.text.length));
}
