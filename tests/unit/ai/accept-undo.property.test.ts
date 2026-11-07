// @vitest-environment jsdom
import { undo } from '@codemirror/commands';
import { EditorSelection, EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { history } from '@codemirror/commands';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

function acceptAndUndo(text: string, from: number, to: number, replacement: string): boolean {
  const view = new EditorView({
    state: EditorState.create({ doc: text, extensions: [history()] }),
  });

  try {
    const original = view.state.doc.toString();
    view.dispatch({
      changes: [{ from, to, insert: replacement }],
      selection: EditorSelection.single(from + replacement.length),
      userEvent: 'ai.accept',
    });
    if (view.state.doc.toString() === original) {
      return true;
    }
    expect(view.state.doc.toString()).not.toBe(original);
    undo(view);
    return view.state.doc.toString() === original;
  } finally {
    view.destroy();
  }
}

describe('AI acceptance and undo (FR-007-AC-3, FR-012-AC-3)', () => {
  it('restores the exact original document with one undo for any text and range', () => {
    fc.assert(
      fc.property(
        fc.string({ unit: 'grapheme' }),
        fc.nat(500),
        fc.nat(500),
        fc.string({ unit: 'grapheme' }),
        (text, a, b, replacement) => {
          const length = text.length;
          const low = Math.min(a, b) % (length + 1);
          const high = low + (Math.max(a, b) % (length - low + 1));
          return acceptAndUndo(text, low, high, replacement);
        },
      ),
      { numRuns: 25 },
    );
  });

  it('restores the original after an insert-type acceptance', () => {
    expect(acceptAndUndo('body text', 5, 5, ' continuation')).toBe(true);
  });
});
