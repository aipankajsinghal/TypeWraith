import {
  cursorLineDown,
  cursorLineUp,
  deleteCharForward,
  history,
  historyKeymap,
  insertNewline,
  insertTab,
  selectLineDown,
  selectLineUp,
} from '@codemirror/commands';
import {
  acceptCompletion,
  autocompletion,
  closeCompletion,
  completionStatus,
} from '@codemirror/autocomplete';
import { Compartment, EditorState, Prec } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { resolveBindings } from '../commands/keymap';
import type { CommandRegistry } from '../commands/registry';
import { KeySequenceMachine } from '../commands/state-machine';
import { graphemeColumn } from '../utils/unicode';
import { applyIntent, buildContext, type AdapterHooks } from './command-adapter';
import { blockHighlight } from './decorations/block-highlight';
import { dotLineDimming } from './decorations/dot-lines';
import { focusDecorations } from './decorations/focus';
import { ghostDecorations, ghostField } from './decorations/ghost-text';
import { dotCompletionSource } from './dot-completion';
import { overwriteInputHandler } from './overwrite';
import { blockField, docVersionField, focusField, overwriteField, typewriterField } from './state';
import { retroTheme } from './theme-retro';
import { typewriterScroll } from './typewriter';
import { smartTypography } from './typography-filter';

export interface EditorStatus {
  line: number;
  column: number;
  mode: 'classic' | 'compatible';
  overwrite: boolean;
  length: number;
  focus: boolean;
  typewriter: boolean;
}

export interface EditorOptions {
  parent: HTMLElement;
  registry: CommandRegistry;
  hooks: AdapterHooks;
  initialText?: string;
  onPrefixMenu?: (prefix: string, combos: string[]) => void;
  onPrefixHide?: () => void;
  onStatus?: (status: EditorStatus) => void;
  onDocChanged?: (view: EditorView) => void;
}

export interface EditorHandle {
  view: EditorView;
  destroy: () => void;
}

export function createEditor(options: EditorOptions): EditorHandle {
  const machine = new KeySequenceMachine(resolveBindings(options.hooks.prefs.keyboardMode));
  const themeCompartment = new Compartment();
  let menuTimer: ReturnType<typeof setTimeout> | undefined;

  const clearMenuTimer = (): void => {
    if (menuTimer !== undefined) {
      clearTimeout(menuTimer);
      menuTimer = undefined;
    }
  };

  const emitStatus = (view: EditorView): void => {
    const selection = view.state.selection.main;
    const line = view.state.doc.lineAt(selection.head);
    options.onStatus?.({
      line: line.number,
      column: graphemeColumn(line.text, selection.head - line.from),
      mode: options.hooks.prefs.keyboardMode,
      overwrite: options.hooks.prefs.overwrite,
      length: view.state.doc.length,
      focus: view.state.field(focusField),
      typewriter: view.state.field(typewriterField),
    });
  };

  const keydown = EditorView.domEventHandlers({
    keydown(event, view) {
      const completion = completionStatus(view.state);
      if (completion === 'active') {
        if (event.key === 'Enter' || event.key === 'Tab') {
          event.preventDefault();
          event.stopPropagation();
          acceptCompletion(view);
          return true;
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          closeCompletion(view);
          return true;
        }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          return false;
        }
      }

      // The arrow keys follow visual (wrapped) rows, unlike ^E/^X which stay
      // logical. Without this the caret skips every wrapped row in a paragraph.
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        const move = event.shiftKey
          ? event.key === 'ArrowUp'
            ? selectLineUp
            : selectLineDown
          : event.key === 'ArrowUp'
            ? cursorLineUp
            : cursorLineDown;
        if (move(view)) {
          event.preventDefault();
          event.stopPropagation();
          return true;
        }
      }

      const result = machine.feed({
        key: event.key,
        ctrlKey: event.ctrlKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
      });

      if (result.kind === 'none') {
        return false;
      }

      event.preventDefault();
      event.stopPropagation();

      if (result.kind === 'command') {
        clearMenuTimer();
        options.onPrefixHide?.();
        const context = buildContext(view, options.hooks);
        void options.registry
          .run(result.id, context)
          .then((intent) => applyIntent(view, intent, options.hooks));
        return true;
      }

      if (result.kind === 'pending') {
        clearMenuTimer();
        options.onPrefixHide?.();
        const delay = Math.max(20, result.expiresAt - Date.now() + 20);
        menuTimer = setTimeout(() => {
          const ticked = machine.tick();
          if (ticked.kind === 'menu') {
            options.onPrefixMenu?.(ticked.prefix, machine.pendingCombos());
          }
        }, delay);
        return true;
      }

      clearMenuTimer();
      options.onPrefixHide?.();
      return true;
    },
  });

  const state = EditorState.create({
    doc: options.initialText ?? '',
    extensions: [
      history(),
      blockField,
      docVersionField,
      overwriteField,
      focusField,
      typewriterField,
      overwriteInputHandler,
      smartTypography,
      blockHighlight,
      dotLineDimming,
      focusDecorations,
      ghostField,
      ghostDecorations,
      typewriterScroll,
      EditorView.lineWrapping,
      themeCompartment.of(retroTheme),
      autocompletion({
        override: [dotCompletionSource],
        activateOnTyping: true,
        interactionDelay: 0,
        icons: false,
      }),
      // TypeWraith's Alt+U must precede CodeMirror's selection redo binding.
      Prec.high(keydown),
      keymap.of([
        ...historyKeymap,
        {
          key: 'Enter',
          run: (view) => (completionStatus(view.state) === 'active' ? false : insertNewline(view)),
        },
        {
          key: 'Tab',
          run: (view) => (completionStatus(view.state) === 'active' ? false : insertTab(view)),
        },
        { key: 'Delete', run: deleteCharForward },
      ]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          options.onDocChanged?.(update.view);
        }
        if (update.docChanged || update.selectionSet || update.transactions.length > 0) {
          emitStatus(update.view);
        }
      }),
    ],
  });

  const view = new EditorView({ state, parent: options.parent });
  emitStatus(view);

  return {
    view,
    destroy: () => {
      clearMenuTimer();
      view.destroy();
    },
  };
}
