import {
  Decoration,
  ViewPlugin,
  type DecorationSet,
  type EditorView,
  type ViewUpdate,
} from '@codemirror/view';
import { parseLine } from '../../commands/dot-parser';

const dotLine = Decoration.line({ class: 'cm-dot-line' });

/** Dims recognized dot lines in the viewport, without reparsing the whole document. */
function build(view: EditorView): DecorationSet {
  const ranges = [];
  const seen = new Set<number>();

  for (const visible of view.visibleRanges) {
    const first = view.state.doc.lineAt(visible.from).number;
    const last = view.state.doc.lineAt(Math.min(visible.to, view.state.doc.length)).number;

    for (let number = first; number <= last; number += 1) {
      if (seen.has(number)) continue;
      seen.add(number);
      const line = view.state.doc.line(number);
      const dot = parseLine(line.text, number);
      if (dot && dot.kind !== 'unknown') ranges.push(dotLine.range(line.from));
    }
  }

  return Decoration.set(ranges);
}

export const dotLineDimming = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = build(view);
    }

    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) {
        this.decorations = build(update.view);
      }
    }
  },
  {
    decorations: (value) => value.decorations,
  },
);
