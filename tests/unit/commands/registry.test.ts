import { describe, expect, it } from 'vitest';
import {
  CommandRegistry,
  NOOP,
  type CommandContext,
  type CommandIntent,
} from '../../../src/commands/registry';

const context: CommandContext = {
  doc: { text: 'hello', version: 1 },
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
};

describe('CommandRegistry', () => {
  it('runs a registered handler and returns its intent', async () => {
    const registry = new CommandRegistry();
    const intent: CommandIntent = {
      kind: 'transaction',
      changes: [{ from: 0, to: 0, insert: 'x' }],
    };
    registry.register('insertX', () => intent);

    await expect(registry.run('insertX', context)).resolves.toEqual(intent);
  });

  it('returns NOOP for an unregistered command', async () => {
    await expect(new CommandRegistry().run('missing', context)).resolves.toBe(NOOP);
  });

  it('rejects duplicate registration', () => {
    const registry = new CommandRegistry();
    registry.register('save', () => NOOP);
    expect(() => registry.register('save', () => NOOP)).toThrow(/already registered/);
  });

  it('passes the pure context through unchanged', async () => {
    const registry = new CommandRegistry();
    registry.register('echo', (ctx) => ({
      kind: 'effect',
      effect: 'export',
      payload: ctx.doc.text,
    }));
    await expect(registry.run('echo', context)).resolves.toEqual({
      kind: 'effect',
      effect: 'export',
      payload: 'hello',
    });
  });
});
