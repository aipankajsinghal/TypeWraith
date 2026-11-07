import { EditorState } from '@codemirror/state';
import { describe, expect, it } from 'vitest';
import { blockField, setBlockEffect } from '../../../src/editor/state';

function stateWithBlock() {
  const state = EditorState.create({
    doc: 'one\ntwo\nthree',
    extensions: [blockField],
  });
  return state.update({
    effects: setBlockEffect.of({ begin: 4, end: 7, hidden: false }),
  }).state;
}

describe('block marker mapping (FR-004)', () => {
  it('moves the block when text is inserted above it', () => {
    const state = stateWithBlock();
    const next = state.update({ changes: { from: 0, insert: 'X\n' } }).state.field(blockField);
    expect(next).toMatchObject({ begin: 6, end: 9 });
    expect(next).not.toBeNull();
    expect(next!.end).toBeLessThanOrEqual(state.doc.length + 2);
  });

  it('moves the block when text above it is deleted', () => {
    const state = stateWithBlock();
    const next = state.update({ changes: { from: 0, to: 4 } }).state.field(blockField);
    expect(next).toMatchObject({ begin: 0, end: 3 });
  });

  it('clamps the block when the document shrinks past it', () => {
    const state = stateWithBlock();
    const next = state
      .update({ changes: { from: 0, to: state.doc.length } })
      .state.field(blockField);
    expect(next).toMatchObject({ begin: 0, end: 0 });
  });

  it('lets an explicit block effect replace the mapped range', () => {
    const state = stateWithBlock();
    const next = state
      .update({
        changes: { from: 0, insert: 'X\n' },
        effects: setBlockEffect.of(null),
      })
      .state.field(blockField);
    expect(next).toBeNull();
  });
});
