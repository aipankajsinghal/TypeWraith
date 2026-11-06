import { EditorView } from '@codemirror/view';
import { typewriterField } from './state';

/** Keeps the caret line near the vertical center while typing or moving. */
export const typewriterScroll = EditorView.updateListener.of((update) => {
  if (!update.state.field(typewriterField)) return;
  if (!update.docChanged && !update.selectionSet) return;

  const view = update.view;
  requestAnimationFrame(() => {
    if (!view.state.field(typewriterField)) return;
    view.dispatch({
      effects: EditorView.scrollIntoView(view.state.selection.main.head, { y: 'center' }),
    });
  });
});
