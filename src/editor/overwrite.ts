import { EditorSelection } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { nextGraphemeEnd } from '../utils/unicode';
import { overwriteField } from './state';

/** Replace the next grapheme instead of inserting, when overwrite is on. */
export const overwriteInputHandler = EditorView.inputHandler.of((view, from, to, text) => {
  if (!view.state.field(overwriteField) || from !== to) return false;

  const document = view.state.doc.toString();
  const end = nextGraphemeEnd(document, to);
  if (end <= to) return false;

  view.dispatch({
    changes: [{ from: to, to: end, insert: text }],
    selection: EditorSelection.cursor(from + text.length),
    userEvent: 'input.overwrite',
  });
  return true;
});
