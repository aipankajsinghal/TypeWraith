import { describe, expect, it } from 'vitest';
import {
  extractWorkersAiDelta,
  WorkersAiFrameParser,
} from '../../../worker/src/providers/frames';

describe('Workers AI frame translation (T-M4-17)', () => {
  it('extracts the response field from a data frame', () => {
    expect(extractWorkersAiDelta('data: {"response":"hello"}')).toBe('hello');
    expect(extractWorkersAiDelta('data: {"response":""}')).toBe('');
    expect(extractWorkersAiDelta('data: [DONE]')).toBeNull();
    expect(extractWorkersAiDelta('event: ping')).toBeNull();
  });

  it('handles a chunk split in the middle of a frame', () => {
    const parser = new WorkersAiFrameParser();
    expect(parser.push('data: {"resp')).toEqual([]);
    expect(parser.push('onse":"hel')).toEqual([]);
    expect(parser.push('lo"}\n')).toEqual(['hello']);
  });

  it('emits multiple deltas from one chunk', () => {
    const parser = new WorkersAiFrameParser();
    expect(
      parser.push('data: {"response":"a"}\ndata: {"response":"b"}\n'),
    ).toEqual(['a', 'b']);
  });
});
