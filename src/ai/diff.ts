import { diffWordsWithSpace } from 'diff';

export type DiffKind = 'same' | 'added' | 'removed';

export interface DiffPart {
  text: string;
  kind: DiffKind;
}

/** Word-level diff for a replace suggestion. Insert suggestions pass an empty original. */
export function diffWords(original: string, suggestion: string): DiffPart[] {
  return diffWordsWithSpace(original, suggestion).map((part) => ({
    text: part.value,
    kind: part.added ? 'added' : part.removed ? 'removed' : 'same',
  }));
}
