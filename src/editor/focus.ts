export interface ParagraphLines {
  first: number;
  last: number;
}

/** Finds the paragraph around a line, using blank lines as boundaries. */
export function paragraphLinesAt(lines: readonly string[], lineNumber: number): ParagraphLines {
  const line = Math.max(1, Math.min(lines.length, lineNumber));
  if ((lines[line - 1] ?? '').trim() === '') return { first: line, last: line };

  let first = line;
  let last = line;
  while (first > 1 && (lines[first - 2] ?? '').trim() !== '') first -= 1;
  while (last < lines.length && (lines[last] ?? '').trim() !== '') last += 1;
  return { first, last };
}
