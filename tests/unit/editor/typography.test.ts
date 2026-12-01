import { describe, expect, it } from 'vitest';
import { typographicEdit } from '../../../src/editor/typography';

describe('smart typography (FR-009)', () => {
  it('turns a double hyphen into an em dash', () => {
    expect(typographicEdit('wait ', '-')).toBeNull();
    expect(typographicEdit('wait -', '-')).toEqual({ remove: 1, insert: '—' });
  });

  it('does not turn a Markdown rule into an em dash', () => {
    expect(typographicEdit('-', '-')).toBeNull();
    expect(typographicEdit('--', '-')).toBeNull();
  });

  it('turns three dots into an ellipsis', () => {
    expect(typographicEdit('wait..', '.')).toEqual({ remove: 2, insert: '…' });
  });

  it('chooses opening and closing double quotes', () => {
    expect(typographicEdit('', '"')).toEqual({ remove: 0, insert: '“' });
    expect(typographicEdit('He said ', '"')).toEqual({ remove: 0, insert: '“' });
    expect(typographicEdit('word', '"')).toEqual({ remove: 0, insert: '”' });
  });

  it('uses a right quote for apostrophes and a left quote at word start', () => {
    expect(typographicEdit('don', "'")).toEqual({ remove: 0, insert: '’' });
    expect(typographicEdit('', "'")).toEqual({ remove: 0, insert: '‘' });
    expect(typographicEdit('(', "'")).toEqual({ remove: 0, insert: '‘' });
  });

  it('opens a nested single quote after an opening double quote (A-018)', () => {
    // The reported case: a single quote nested inside an open double quote opens.
    expect(typographicEdit('He said “', "'")).toEqual({ remove: 0, insert: '‘' });
    // A second single quote closes the one that is already open.
    expect(typographicEdit('He said ‘', "'")).toEqual({ remove: 0, insert: '’' });
    // An apostrophe inside a word always closes, even inside a quote.
    expect(typographicEdit('said “hi', "'")).toEqual({ remove: 0, insert: '’' });
  });

  it('closes a double quote nested inside an opening double quote', () => {
    expect(typographicEdit('He said “', '"')).toEqual({ remove: 0, insert: '”' });
  });

  it('leaves ordinary keys alone', () => {
    expect(typographicEdit('word', 'x')).toBeNull();
    expect(typographicEdit('word', ' ')).toBeNull();
  });
});
