import type { AiProvider } from './provider';

export const mockProvider: AiProvider = {
  name: 'mock',
  async *stream(request): AsyncIterable<string> {
    const text =
      request.type === 'insert'
        ? 'The next sentence arrived quietly, as if it had always been there.'
        : 'A tighter, clearer version of the original paragraph.';
    for (const chunk of text.match(/.{1,12}/g) ?? [text]) {
      yield chunk;
    }
  },
};
