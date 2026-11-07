export type ThemeName = 'green' | 'amber';
export type KeyboardModeName = 'classic' | 'compatible';

export interface DocumentSnapshot {
  text: string;
  version: number;
}

export interface SelectionSnapshot {
  from: number;
  to: number;
}

export interface BlockSnapshot {
  begin: number;
  end: number;
  hidden: boolean;
}

export interface Preferences {
  keyboardMode: KeyboardModeName;
  theme: ThemeName;
  overwrite: boolean;
  focusMode: boolean;
  typewriterMode: boolean;
}

export interface CommandContext {
  doc: DocumentSnapshot;
  selection: SelectionSnapshot;
  block: BlockSnapshot | null;
  prefs: Preferences;
  pageSize: number;
}

export interface Change {
  from: number;
  to: number;
  insert: string;
}

export type CommandIntent =
  | {
      kind: 'transaction';
      changes: readonly Change[];
      selection?: SelectionSnapshot;
      userEvent?: string;
      block?: BlockSnapshot | null;
    }
  | { kind: 'selection'; selection: SelectionSnapshot }
  | { kind: 'block'; block: BlockSnapshot | null }
  | { kind: 'preferences'; prefs: Partial<Preferences> }
  | { kind: 'compound'; intents: readonly CommandIntent[] }
  | {
      kind: 'effect';
      effect:
        | 'save'
        | 'save-and-exit'
        | 'quit'
        | 'export'
        | 'ai-run'
        | 'ghost-accept'
        | 'ghost-reject'
        | 'help'
        | 'outline-toggle'
        | 'notice'
        | 'break'
        | 'undo'
        | 'redo';
      payload?: unknown;
    }
  | { kind: 'noop' };

export const NOOP: CommandIntent = { kind: 'noop' };

export type CommandHandler = (context: CommandContext) => CommandIntent | Promise<CommandIntent>;

/**
 * Pure command table. Handlers describe an intent; only the editor adapter
 * applies it to CodeMirror. Nothing here may import React or CodeMirror.
 */
export class CommandRegistry {
  private readonly handlers = new Map<string, CommandHandler>();

  register(id: string, handler: CommandHandler): this {
    if (this.handlers.has(id)) {
      throw new Error(`Command already registered: ${id}`);
    }
    this.handlers.set(id, handler);
    return this;
  }

  has(id: string): boolean {
    return this.handlers.has(id);
  }

  get(id: string): CommandHandler | undefined {
    return this.handlers.get(id);
  }

  async run(id: string, context: CommandContext): Promise<CommandIntent> {
    const handler = this.handlers.get(id);
    return handler ? handler(context) : NOOP;
  }
}
