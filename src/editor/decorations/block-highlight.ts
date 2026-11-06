import {
  Decoration,
  ViewPlugin,
  type DecorationSet,
  type EditorView,
  type ViewUpdate,
} from '@codemirror/view';
import { blockField } from '../state';

const blockMark = Decoration.mark({ class: 'cm-block' });

function build(view: EditorView): DecorationSet {
  const block = view.state.field(blockField);
  if (!block || block.hidden) return Decoration.none;

  const from = Math.min(block.begin, block.end);
  const to = Math.max(block.begin, block.end);
  if (from === to) return Decoration.none;

  return Decoration.set([blockMark.range(from, to)]);
}

export const blockHighlight = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = build(view);
    }

    update(update: ViewUpdate) {
      if (update.docChanged || update.transactions.length > 0) {
        this.decorations = build(update.view);
      }
    }
  },
  {
    decorations: (value) => value.decorations,
  },
);
