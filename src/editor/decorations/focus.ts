import { Decoration, EditorView, type DecorationSet } from '@codemirror/view';
import { paragraphLinesAt } from '../focus';
import { focusField } from '../state';

const dim = Decoration.line({ class: 'cm-focus-dim' });

/** Dims every line outside the paragraph holding the cursor. */
export const focusDecorations = EditorView.decorations.compute(
  [focusField, 'doc', 'selection'],
  (state): DecorationSet => {
    if (!state.field(focusField) || state.doc.length === 0) return Decoration.none;

    const text = state.doc.toString();
    const lines = text.split('\n');
    const cursorLine = state.doc.lineAt(state.selection.main.head).number;
    const range = paragraphLinesAt(lines, cursorLine);

    const decorations = [];
    for (let number = 1; number <= state.doc.lines; number += 1) {
      if (number >= range.first && number <= range.last) continue;
      decorations.push(dim.range(state.doc.line(number).from));
    }
    return Decoration.set(decorations);
  },
);
