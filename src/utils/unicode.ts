const segmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter('en', { granularity: 'grapheme' })
    : null;

export function graphemes(text: string): string[] {
  if (!segmenter) return Array.from(text);
  return Array.from(segmenter.segment(text), (part) => part.segment);
}

export function graphemeLength(text: string): number {
  return graphemes(text).length;
}

/** 1-based column measured in grapheme clusters. */
export function graphemeColumn(lineText: string, offset: number): number {
  return graphemeLength(lineText.slice(0, Math.max(0, offset))) + 1;
}

/** The UTF-16 offset reached after `column` grapheme clusters of `lineText`. */
export function graphemeOffset(lineText: string, column: number): number {
  const parts = graphemes(lineText);
  const count = Math.max(0, Math.min(parts.length, column));
  let offset = 0;
  for (let index = 0; index < count; index += 1) {
    offset += parts[index]?.length ?? 0;
  }
  return offset;
}

export function nextGraphemeEnd(text: string, pos: number): number {
  const at = Math.max(0, Math.min(text.length, pos));
  if (at >= text.length) return text.length;

  if (segmenter) {
    const iterator = segmenter.segment(text.slice(at))[Symbol.iterator]();
    const first = iterator.next();
    if (!first.done) return at + first.value.segment.length;
  }

  const code = text.charCodeAt(at);
  if (code >= 0xd800 && code <= 0xdbff && at + 1 < text.length) {
    const low = text.charCodeAt(at + 1);
    if (low >= 0xdc00 && low <= 0xdfff) return at + 2;
  }
  return at + 1;
}

export function previousGraphemeStart(text: string, pos: number): number {
  const at = Math.max(0, Math.min(text.length, pos));
  if (at <= 0) return 0;
  const parts = graphemes(text.slice(0, at));
  const last = parts[parts.length - 1];
  return last ? at - last.length : 0;
}
