import { StateEffect, StateField } from '@codemirror/state';
import type { BlockSnapshot } from '../commands/registry';

export const setBlockEffect = StateEffect.define<BlockSnapshot | null>();
export const setOverwriteEffect = StateEffect.define<boolean>();
export const setFocusEffect = StateEffect.define<boolean>();
export const setTypewriterEffect = StateEffect.define<boolean>();

export const blockField = StateField.define<BlockSnapshot | null>({
  create: () => null,
  update(value, transaction) {
    let next = value;
    if (next && transaction.docChanged) {
      next = {
        ...next,
        begin: Math.min(transaction.newDoc.length, transaction.changes.mapPos(next.begin, -1)),
        end: Math.min(transaction.newDoc.length, transaction.changes.mapPos(next.end, 1)),
      };
    }
    for (const effect of transaction.effects) {
      if (effect.is(setBlockEffect)) next = effect.value;
    }
    return next;
  },
});

export const docVersionField = StateField.define<number>({
  create: () => 0,
  update(value, transaction) {
    return transaction.docChanged ? value + 1 : value;
  },
});

export const overwriteField = StateField.define<boolean>({
  create: () => false,
  update(value, transaction) {
    let next = value;
    for (const effect of transaction.effects) {
      if (effect.is(setOverwriteEffect)) next = effect.value;
    }
    return next;
  },
});

export const focusField = StateField.define<boolean>({
  create: () => false,
  update(value, transaction) {
    let next = value;
    for (const effect of transaction.effects) {
      if (effect.is(setFocusEffect)) next = effect.value;
    }
    return next;
  },
});

export const typewriterField = StateField.define<boolean>({
  create: () => false,
  update(value, transaction) {
    let next = value;
    for (const effect of transaction.effects) {
      if (effect.is(setTypewriterEffect)) next = effect.value;
    }
    return next;
  },
});
