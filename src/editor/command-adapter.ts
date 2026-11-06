import { redo, undo } from '@codemirror/commands';
import { EditorSelection } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';
import type { CommandContext, CommandIntent, Preferences } from '../commands/registry';
import { blockField, docVersionField, setBlockEffect } from './state';

export interface AdapterHooks {
  prefs: Preferences;
  pageSize: number;
  onPreferences?: (prefs: Partial<Preferences>) => void;
  onEffect?: (effect: string, payload?: unknown) => void;
}

export function buildContext(view: EditorView, hooks: AdapterHooks): CommandContext {
  const selection = view.state.selection.main;
  return {
    doc: { text: view.state.doc.toString(), version: view.state.field(docVersionField) },
    selection: { from: selection.from, to: selection.to },
    block: view.state.field(blockField),
    prefs: hooks.prefs,
    pageSize: hooks.pageSize,
  };
}

/** The only place that turns a pure CommandIntent into a CodeMirror update. */
export function applyIntent(view: EditorView, intent: CommandIntent, hooks: AdapterHooks): void {
  switch (intent.kind) {
    case 'transaction': {
      view.dispatch({
        changes: [...intent.changes],
        selection: intent.selection
          ? EditorSelection.single(intent.selection.from, intent.selection.to)
          : undefined,
        userEvent: intent.userEvent,
        effects: intent.block !== undefined ? setBlockEffect.of(intent.block) : undefined,
      });
      break;
    }
    case 'selection':
      view.dispatch({
        selection: EditorSelection.single(intent.selection.from, intent.selection.to),
        userEvent: 'select',
      });
      break;
    case 'block':
      view.dispatch({ effects: setBlockEffect.of(intent.block) });
      break;
    case 'preferences':
      hooks.onPreferences?.(intent.prefs);
      break;
    case 'compound':
      for (const child of intent.intents) {
        applyIntent(view, child, hooks);
      }
      break;
    case 'effect':
      if (intent.effect === 'undo') {
        undo(view);
      } else if (intent.effect === 'redo') {
        redo(view);
      } else {
        hooks.onEffect?.(intent.effect, intent.payload);
      }
      break;
    case 'noop':
      break;
  }
}

export function blockFrom(view: EditorView) {
  return view.state.field(blockField);
}
