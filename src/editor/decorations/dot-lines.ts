import {
  Decoration,
  ViewPlugin,
  type DecorationSet,
  type EditorView,
  type ViewUpdate,
} from '@codemirror/view';
import { parseDocument } from '../../commands/dot-parser';

const dotLine = Decoration.line({ class: 'cm-dot-line' });

function build(view: EditorView): DecorationSet {
  const { dots } = parseDocument(view.state.doc.toString());
  const ranges = dots
    .filter((dot) => dot.kind !== 'unknown')
    .map((dot) => {
      const number = Math.min(Math.max(1, dot.line), view.state.doc.lines);
      return dotLine.range(view.state.doc.line(number).from);
    });
  return Decoration.set(ranges);
}

export const dotLineDimming = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = build(view);
    }

    update(update: ViewUpdate) {
      if (update.docChanged) {
        this.decorations = build(update.view);
      }
    }
  },
  {
    decorations: (value) => value.decorations,
  },
);
