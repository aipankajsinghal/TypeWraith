import { beforeEach, describe, expect, it } from 'vitest';
import { registerDefaultHandlers } from '../../../src/commands/handlers';
import {
  CommandRegistry,
  type BlockSnapshot,
  type CommandContext,
  type CommandIntent,
} from '../../../src/commands/registry';

function context(partial: Partial<CommandContext> = {}): CommandContext {
  return {
    doc: { text: '', version: 0 },
    selection: { from: 0, to: 0 },
    block: null,
    prefs: {
      keyboardMode: 'compatible',
      theme: 'green',
      overwrite: false,
      focusMode: false,
      typewriterMode: false,
    },
    pageSize: 30,
    ...partial,
  };
}

function block(begin: number, end: number, hidden = false): BlockSnapshot {
  return { begin, end, hidden };
}

describe('default handlers', () => {
  let registry: CommandRegistry;

  beforeEach(() => {
    registry = registerDefaultHandlers(new CommandRegistry());
  });

  it('reports find and replace as P1 notices instead of doing nothing', async () => {
    const find = await registry.run('find', context());
    expect(find).toMatchObject({ kind: 'effect', effect: 'notice' });
    const replace = await registry.run('replace', context());
    expect(replace).toMatchObject({ kind: 'effect', effect: 'notice' });
  });

  it('targets only the prose paragraph, not the directive above it (A-003)', async () => {
    const text = '.ai tighten\nHello world\nsecond line';
    const intent = await registry.run(
      'aiRun',
      context({
        doc: { text, version: 0 },
        selection: { from: text.indexOf('Hello'), to: text.indexOf('Hello') },
      }),
    );

    expect(intent).toMatchObject({ kind: 'effect', effect: 'ai-run' });
    const payload = (intent as { payload: { from: number; to: number; originalText: string } })
      .payload;
    expect(payload.originalText).toBe('Hello world\nsecond line');
    expect(payload.from).toBe('.ai tighten\n'.length);
    // The directive must survive an accept, so the range cannot start at 0.
    expect(payload.from).toBeGreaterThan(0);
  });

  async function run(id: string, ctx: CommandContext): Promise<CommandIntent> {
    return registry.run(id, ctx);
  }

  it('registers cursor, delete, block, history, file, and preference commands', () => {
    for (const id of [
      'cursorUp',
      'cursorDown',
      'cursorLeft',
      'cursorRight',
      'wordLeft',
      'wordRight',
      'pageUp',
      'pageDown',
      'lineStart',
      'lineEnd',
      'docStart',
      'docEnd',
      'deleteChar',
      'deleteWord',
      'deleteLine',
      'backspace',
      'blockBegin',
      'blockEnd',
      'blockCopy',
      'blockMove',
      'blockDelete',
      'blockHide',
      'undo',
      'redo',
      'save',
      'saveDone',
      'quit',
      'overwriteToggle',
    ]) {
      expect(registry.has(id), id).toBe(true);
    }
  });

  it('moves the cursor with diamond and word commands', async () => {
    const text = 'one\ntwo';
    expect(
      await run(
        'cursorLeft',
        context({ doc: { text: 'abc', version: 0 }, selection: { from: 2, to: 2 } }),
      ),
    ).toEqual({ kind: 'selection', selection: { from: 1, to: 1 } });
    expect(
      await run(
        'cursorRight',
        context({ doc: { text: 'abc', version: 0 }, selection: { from: 1, to: 1 } }),
      ),
    ).toEqual({ kind: 'selection', selection: { from: 2, to: 2 } });
    expect(
      await run(
        'cursorDown',
        context({ doc: { text, version: 0 }, selection: { from: 1, to: 1 } }),
      ),
    ).toEqual({
      kind: 'selection',
      selection: { from: 5, to: 5 },
    });
    expect(await run('wordRight', context({ doc: { text: 'hello world', version: 0 } }))).toEqual({
      kind: 'selection',
      selection: { from: 6, to: 6 },
    });
    expect(
      await run(
        'wordLeft',
        context({ doc: { text: 'hello world', version: 0 }, selection: { from: 8, to: 8 } }),
      ),
    ).toEqual({
      kind: 'selection',
      selection: { from: 6, to: 6 },
    });
    expect(await run('docEnd', context({ doc: { text: 'abc', version: 0 } }))).toEqual({
      kind: 'selection',
      selection: { from: 3, to: 3 },
    });
  });

  it('deletes characters, words, lines, and surrogate pairs', async () => {
    expect(await run('deleteChar', context({ doc: { text: 'abc', version: 0 } }))).toMatchObject({
      kind: 'transaction',
      changes: [{ from: 0, to: 1, insert: '' }],
    });
    expect(
      await run('deleteWord', { ...context({ doc: { text: 'hello world', version: 0 } }) }),
    ).toMatchObject({ changes: [{ from: 0, to: 6, insert: '' }] });
    expect(
      await run(
        'deleteLine',
        context({ doc: { text: 'one\ntwo', version: 0 }, selection: { from: 1, to: 1 } }),
      ),
    ).toMatchObject({ changes: [{ from: 0, to: 4, insert: '' }] });
    expect(
      await run(
        'backspace',
        context({ doc: { text: 'a😀b', version: 0 }, selection: { from: 3, to: 3 } }),
      ),
    ).toMatchObject({ changes: [{ from: 1, to: 3, insert: '' }] });
  });

  it('marks, copies, moves, deletes, and hides blocks', async () => {
    const begin = await run(
      'blockBegin',
      context({ doc: { text: 'abc', version: 0 }, selection: { from: 0, to: 0 } }),
    );
    expect(begin).toEqual({ kind: 'block', block: block(0, 0) });

    const end = await run(
      'blockEnd',
      context({
        doc: { text: 'abc', version: 0 },
        selection: { from: 2, to: 2 },
        block: block(0, 0),
      }),
    );
    expect(end).toEqual({ kind: 'block', block: block(0, 2) });

    const copy = await run(
      'blockCopy',
      context({
        doc: { text: 'abc', version: 0 },
        selection: { from: 3, to: 3 },
        block: block(0, 2),
      }),
    );
    expect(copy).toMatchObject({
      kind: 'transaction',
      changes: [{ from: 3, to: 3, insert: 'ab' }],
      selection: { from: 5, to: 5 },
    });

    const move = await run(
      'blockMove',
      context({
        doc: { text: 'abcdef', version: 0 },
        selection: { from: 5, to: 5 },
        block: block(0, 2),
      }),
    );
    expect(move).toMatchObject({ kind: 'transaction', block: null });

    const deleteBlock = await run(
      'blockDelete',
      context({ doc: { text: 'abc', version: 0 }, block: block(0, 2) }),
    );
    expect(deleteBlock).toMatchObject({
      kind: 'transaction',
      changes: [{ from: 0, to: 2, insert: '' }],
      block: null,
    });

    const hide = await run(
      'blockHide',
      context({ doc: { text: 'abc', version: 0 }, block: block(0, 2) }),
    );
    expect(hide).toEqual({ kind: 'block', block: block(0, 2, true) });
  });

  it('returns effects for history and file commands', async () => {
    expect(await run('undo', context())).toEqual({ kind: 'effect', effect: 'undo' });
    expect(await run('redo', context())).toEqual({ kind: 'effect', effect: 'redo' });
    expect(await run('save', context())).toEqual({ kind: 'effect', effect: 'save' });
    expect(await run('quit', context())).toEqual({ kind: 'effect', effect: 'quit' });
  });

  it('toggles overwrite through preferences', async () => {
    expect(await run('overwriteToggle', context())).toEqual({
      kind: 'preferences',
      prefs: { overwrite: true },
    });
  });
});
