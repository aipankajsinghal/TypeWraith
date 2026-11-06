import { buildMessages } from '../prompts';
import type { AiProvider, AiStreamRequest, ProviderContext } from './provider';
import { WorkersAiFrameParser } from './frames';

export { extractWorkersAiDelta, WorkersAiFrameParser } from './frames';

export const workersAiProvider: AiProvider = {
  name: 'workers-ai',
  async *stream(request: AiStreamRequest, context: ProviderContext): AsyncIterable<string> {
    if (!context.env.AI) {
      throw new Error('Workers AI binding is not configured');
    }

    const messages = buildMessages(request);
    const response = await context.env.AI.run(context.model, { messages, stream: true });

    if (!(response instanceof ReadableStream)) {
      throw new Error('Provider did not return a stream');
    }

    const reader = response.getReader();
    const decoder = new TextDecoder();
    const parser = new WorkersAiFrameParser();

    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      for (const delta of parser.push(decoder.decode(value, { stream: true }))) {
        yield delta;
      }
    }

    for (const delta of parser.flush()) yield delta;
  },
};
