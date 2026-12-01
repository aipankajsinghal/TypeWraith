import { describe, expect, it } from 'vitest';
import { WorkersAiFrameParser } from '../../../worker/src/providers/frames';

describe('Workers AI frame translation (T-M4-17)', () => {
  it('extracts the response field from a data frame', () => {
    const parser = new WorkersAiFrameParser();
    expect(parser.push('event: ping\r\ndata: {"response":"hello"}\r')).toEqual([]);
    expect(parser.push('\ndata: {"response":""}\n')).toEqual(['hello', '']);
    expect(parser.complete).toBe(false);
    expect(parser.push('data: [DONE]\n\n')).toEqual([]);
    expect(parser.complete).toBe(true);
  });

  it('handles a chunk split in the middle of a frame', () => {
    const parser = new WorkersAiFrameParser();
    expect(parser.push('data: {"resp')).toEqual([]);
    expect(parser.push('onse":"hel')).toEqual([]);
    expect(parser.push('lo"}\n')).toEqual(['hello']);
  });

  it('emits multiple deltas from one chunk', () => {
    const parser = new WorkersAiFrameParser();
    expect(parser.push('data: {"response":"a"}\ndata: {"response":"b"}\n')).toEqual(['a', 'b']);
  });
});
