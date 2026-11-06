import { EditorView } from '@codemirror/view';
import { typographicEdit } from './typography';

/** Applies the typography rules only to ordinary typed characters, never dot lines. */
export const smartTypography = EditorView.inputHandler.of((view, from, to, text) => {
  if (from !== to || text.length !== 1) return false;

  const line = view.state.doc.lineAt(from);
  if (line.text.startsWith('.')) return false;

  const before = line.text.slice(0, from - line.from);
  const edit = typographicEdit(before, text);
  if (!edit) return false;

  view.dispatch({
    changes: { from: from - edit.remove, to, insert: edit.insert },
    selection: { anchor: from - edit.remove + edit.insert.length },
    userEvent: 'input.type',
  });
  return true;
});
