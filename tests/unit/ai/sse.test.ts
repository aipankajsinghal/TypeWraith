import { describe, expect, it } from 'vitest';
import { SseParser } from '../../../src/ai/sse';

describe('SseParser', () => {
  it('parses a complete event', () => {
    const parser = new SseParser();
    expect(parser.push('event: delta\ndata: {"text":"hi"}\n\n')).toEqual([
      { event: 'delta', data: '{"text":"hi"}' },
    ]);
  });

  it('buffers a chunk split anywhere inside an event', () => {
    const parser = new SseParser();
    expect(parser.push('event: del')).toEqual([]);
    expect(parser.push('ta\ndata: {"te')).toEqual([]);
    expect(parser.push('xt":"hi"}\n\n')).toEqual([{ event: 'delta', data: '{"text":"hi"}' }]);
  });

  it('handles CRLF and comments', () => {
    const parser = new SseParser();
    expect(parser.push(': ping\r\nevent: done\r\ndata: {}\r\n\r\n')).toEqual([
      { event: 'done', data: '{}' },
    ]);
  });

  it('joins multiple data lines', () => {
    const parser = new SseParser();
    expect(parser.push('event: delta\ndata: one\ndata: two\n\n')).toEqual([
      { event: 'delta', data: 'one\ntwo' },
    ]);
  });
});
