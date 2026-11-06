export type DiffKind = 'same' | 'added' | 'removed';

export interface DiffPart {
  text: string;
  kind: DiffKind;
}

function tokenize(text: string): string[] {
  return text.match(/\s+|\S+/g) ?? [];
}

function same(tokens: string[]): DiffPart[] {
  return tokens.map((text) => ({ text, kind: 'same' }));
}

function combine(parts: DiffPart[]): DiffPart[] {
  const output: DiffPart[] = [];
  for (const part of parts) {
    const previous = output[output.length - 1];
    if (previous && previous.kind === part.kind) {
      previous.text += part.text;
    } else {
      output.push({ ...part });
    }
  }
  return output;
}

/** Word-level diff for a replace suggestion. Insert suggestions pass an empty original. */
export function diffWords(original: string, suggestion: string): DiffPart[] {
  if (original === suggestion) return original === '' ? [] : [{ text: original, kind: 'same' }];

  const before = tokenize(original);
  const after = tokenize(suggestion);
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) {
    start += 1;
  }

  let endBefore = before.length;
  let endAfter = after.length;
  while (endBefore > start && endAfter > start && before[endBefore - 1] === after[endAfter - 1]) {
    endBefore -= 1;
    endAfter -= 1;
  }

  const prefix = before.slice(0, start);
  const suffix = before.slice(endBefore);
  const midBefore = before.slice(start, endBefore);
  const midAfter = after.slice(start, endAfter);

  if (midBefore.length * midAfter.length > 4_000_000) {
    return combine([
      ...same(prefix),
      ...midBefore.map((text) => ({ text, kind: 'removed' as const })),
      ...midAfter.map((text) => ({ text, kind: 'added' as const })),
      ...same(suffix),
    ]);
  }

  const rows = midBefore.length + 1;
  const columns = midAfter.length + 1;
  const table: Uint32Array[] = Array.from({ length: rows }, () => new Uint32Array(columns));

  for (let i = midBefore.length - 1; i >= 0; i -= 1) {
    const row = table[i];
    const next = table[i + 1];
    if (!row || !next) continue;
    for (let j = midAfter.length - 1; j >= 0; j -= 1) {
      row[j] =
        midBefore[i] === midAfter[j]
          ? (next[j + 1] ?? 0) + 1
          : Math.max(next[j] ?? 0, row[j + 1] ?? 0);
    }
  }

  const middle: DiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < midBefore.length && j < midAfter.length) {
    if (midBefore[i] === midAfter[j]) {
      middle.push({ text: midBefore[i] ?? '', kind: 'same' });
      i += 1;
      j += 1;
    } else if ((table[i]?.[j + 1] ?? 0) >= (table[i + 1]?.[j] ?? 0)) {
      middle.push({ text: midAfter[j] ?? '', kind: 'added' });
      j += 1;
    } else {
      middle.push({ text: midBefore[i] ?? '', kind: 'removed' });
      i += 1;
    }
  }
  while (i < midBefore.length) {
    middle.push({ text: midBefore[i] ?? '', kind: 'removed' });
    i += 1;
  }
  while (j < midAfter.length) {
    middle.push({ text: midAfter[j] ?? '', kind: 'added' });
    j += 1;
  }

  return combine([...same(prefix), ...middle, ...same(suffix)]);
}
