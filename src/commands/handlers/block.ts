import { NOOP, type BlockSnapshot, type CommandIntent, type CommandRegistry } from '../registry';

function range(block: BlockSnapshot): { from: number; to: number } {
  return {
    from: Math.min(block.begin, block.end),
    to: Math.max(block.begin, block.end),
  };
}

export function registerBlockHandlers(registry: CommandRegistry): void {
  registry.register('blockBegin', (context) => ({
    kind: 'block',
    block: { begin: context.selection.from, end: context.selection.from, hidden: false },
  }));

  registry.register('blockEnd', (context) =>
    context.block
      ? { kind: 'block', block: { ...context.block, end: context.selection.to } }
      : NOOP,
  );

  registry.register('blockCopy', (context) => {
    if (!context.block) return NOOP;
    const { from, to } = range(context.block);
    if (from === to) return NOOP;

    const text = context.doc.text.slice(from, to);
    const insertAt = context.selection.from;
    return {
      kind: 'transaction',
      changes: [{ from: insertAt, to: insertAt, insert: text }],
      selection: { from: insertAt + text.length, to: insertAt + text.length },
      userEvent: 'block.copy',
    } satisfies CommandIntent;
  });

  registry.register('blockMove', (context) => {
    if (!context.block) return NOOP;
    const { from, to } = range(context.block);
    if (from === to) return NOOP;

    const target = context.selection.from;
    if (target >= from && target <= to) return NOOP;

    const text = context.doc.text.slice(from, to);
    const changes =
      target < from
        ? [
            { from: target, to: target, insert: text },
            { from, to, insert: '' },
          ]
        : [
            { from, to, insert: '' },
            { from: target, to: target, insert: text },
          ];

    const cursor = target < from ? target + text.length : target;
    return {
      kind: 'transaction',
      changes,
      selection: { from: cursor, to: cursor },
      userEvent: 'block.move',
      block: null,
    } satisfies CommandIntent;
  });

  registry.register('blockDelete', (context) => {
    if (!context.block) return NOOP;
    const { from, to } = range(context.block);
    if (from === to) return NOOP;

    return {
      kind: 'transaction',
      changes: [{ from, to, insert: '' }],
      selection: { from, to: from },
      userEvent: 'block.delete',
      block: null,
    } satisfies CommandIntent;
  });

  registry.register('blockHide', (context) =>
    context.block
      ? { kind: 'block', block: { ...context.block, hidden: !context.block.hidden } }
      : NOOP,
  );
}
