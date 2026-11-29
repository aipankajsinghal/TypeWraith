import { describe, expect, it } from 'vitest';
import {
  codePointAfter,
  codePointBefore,
  lineAt,
  lineEnd,
  lineStart,
  moveVertical,
  moveWordLeft,
  moveWordRight,
} from '../../../src/utils/text';

describe('text utilities', () => {
  it('reports line bounds and numbers', () => {
    expect(lineAt('one\ntwo\nthree', 5)).toEqual({ number: 2, from: 4, to: 7, text: 'two' });
    expect(lineStart('one\ntwo', 6)).toBe(4);
    expect(lineEnd('one\ntwo', 4)).toBe(7);
    expect(lineAt('one\n', 4)).toEqual({ number: 2, from: 4, to: 4, text: '' });
  });

  it('maps position 0 to the first line even with a leading newline', () => {
    expect(lineAt('\nabc', 0)).toEqual({ number: 1, from: 0, to: 0, text: '' });
    expect(lineAt('\nabc', 1)).toEqual({ number: 2, from: 1, to: 4, text: 'abc' });
    expect(lineAt('\n', 0)).toEqual({ number: 1, from: 0, to: 0, text: '' });
  });

  it('moves vertically and clamps to line length', () => {
    expect(moveVertical('abc\ndefgh', 1, 1)).toBe(5);
    expect(moveVertical('abc\ndefgh', 5, -1)).toBe(1);
    expect(moveVertical('abc\ndefgh', 8, -1)).toBe(3);
  });

  it('never lands inside a grapheme when moving vertically', () => {
    // Column 1 on the second line is after the emoji, not inside its surrogate pair.
    const pair = 'a\n😀xyz';
    expect(moveVertical(pair, 1, 1)).toBe(4);
    expect(moveVertical(pair, 0, 1)).toBe(2);
    expect(pair.slice(2, 4)).toBe('😀');

    const hindi = '\nabcd';
    expect(moveVertical(hindi, 0, 1)).toBe(1);
    expect(moveVertical(hindi, 1, -1)).toBe(0);
  });

  it('moves by word and line boundaries', () => {
    expect(moveWordLeft('hello world', 8)).toBe(6);
    expect(moveWordRight('hello world', 0)).toBe(6);
    expect(moveWordLeft('hello world', 0)).toBe(0);
    expect(moveWordRight('hello world', 11)).toBe(11);
  });

  it('treats surrogate pairs as one character', () => {
    expect(codePointBefore('a😀b', 3)).toBe(1);
    expect(codePointAfter('a😀b', 1)).toBe(3);
    expect(codePointBefore('a😀b', 1)).toBe(0);
    expect(codePointAfter('a😀b', 3)).toBe(4);
  });
});
