import { graphemeLength, graphemeOffset } from './unicode';

export interface LineInfo {
  number: number;
  from: number;
  to: number;
  text: string;
}

export function clampPos(text: string, pos: number): number {
  return Math.max(0, Math.min(text.length, pos));
}

export function lineAt(text: string, pos: number): LineInfo {
  const at = clampPos(text, pos);
  // Handle position 0 explicitly: unlike `indexOf`, `lastIndexOf` treats a
  // negative offset as 0, which would map position 0 to the second line in a
  // document that starts with a newline.
  const from = at === 0 ? 0 : text.lastIndexOf('\n', at - 1) + 1;
  const nextBreak = text.indexOf('\n', at);
  const to = nextBreak === -1 ? text.length : nextBreak;
  const before = text.slice(0, from);
  const number = (before.match(/\n/g)?.length ?? 0) + 1;
  return { number, from, to, text: text.slice(from, to) };
}

export function lineCount(text: string): number {
  return text.split('\n').length;
}

function lineStartByNumber(text: string, number: number): number {
  const lines = text.split('\n');
  const target = Math.max(1, Math.min(lines.length, number));
  let start = 0;
  for (let index = 0; index < target - 1; index += 1) {
    start += (lines[index]?.length ?? 0) + 1;
  }
  return start;
}

export function moveVertical(text: string, pos: number, delta: number): number {
  const current = lineAt(text, pos);
  const column = graphemeLength(text.slice(current.from, clampPos(text, pos)));
  const start = lineStartByNumber(text, current.number + delta);
  const targetLine = lineAt(text, start);
  return start + graphemeOffset(targetLine.text, column);
}

export function moveWordLeft(text: string, pos: number): number {
  let index = clampPos(text, pos);
  while (index > 0 && /\s/.test(text[index - 1] ?? '')) {
    index -= 1;
  }
  while (index > 0 && !/\s/.test(text[index - 1] ?? '')) {
    index -= 1;
  }
  return index;
}

export function moveWordRight(text: string, pos: number): number {
  let index = clampPos(text, pos);
  while (index < text.length && !/\s/.test(text[index] ?? '')) {
    index += 1;
  }
  while (index < text.length && /\s/.test(text[index] ?? '')) {
    index += 1;
  }
  return index;
}

export function codePointBefore(text: string, pos: number): number {
  const at = clampPos(text, pos);
  if (at <= 0) return 0;
  const low = text.charCodeAt(at - 1);
  if (low >= 0xdc00 && low <= 0xdfff && at >= 2) {
    const high = text.charCodeAt(at - 2);
    if (high >= 0xd800 && high <= 0xdbff) return at - 2;
  }
  return at - 1;
}

export function codePointAfter(text: string, pos: number): number {
  const at = clampPos(text, pos);
  if (at >= text.length) return text.length;
  const high = text.charCodeAt(at);
  if (high >= 0xd800 && high <= 0xdbff && at + 1 < text.length) {
    const low = text.charCodeAt(at + 1);
    if (low >= 0xdc00 && low <= 0xdfff) return at + 2;
  }
  return at + 1;
}

export function lineStart(text: string, pos: number): number {
  return lineAt(text, pos).from;
}

export function lineEnd(text: string, pos: number): number {
  return lineAt(text, pos).to;
}

export function lineStartAt(text: string, number: number): number {
  return lineStartByNumber(text, number);
}

export function lineEndAt(text: string, number: number): number {
  return lineAt(text, lineStartByNumber(text, number)).to;
}
